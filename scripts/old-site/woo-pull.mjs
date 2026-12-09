// Read-only copy of the old WooCommerce shop's private data (orders, customers, coupons, reviews, settings,
// plugins, payment and shipping setup) into scripts/old-site/out/woo/ (gitignored: it holds customer details).
// Re-run right before the domain switch to catch the newest orders.
// Run: node --env-file=.env.local scripts/old-site/woo-pull.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const API = 'https://saudagarperfumers.in/wp-json/wc/v3';
const OUT = new URL('./out/woo/', import.meta.url);
const auth = `consumer_key=${process.env.WOO_CONSUMER_KEY}&consumer_secret=${process.env.WOO_CONSUMER_SECRET}`;
if (!process.env.WOO_CONSUMER_KEY || !process.env.WOO_CONSUMER_SECRET) throw new Error('Add WOO_CONSUMER_KEY and WOO_CONSUMER_SECRET to .env.local');
mkdirSync(OUT, { recursive: true });

async function get(path) {
  const url = `${API}${path}${path.includes('?') ? '&' : '?'}${auth}`;
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (store data move)' } });
      const body = await res.json().catch(() => null);
      if (res.ok) return { body, pages: Number(res.headers.get('x-wp-totalpages') ?? 1) };
      if (res.status < 500 || attempt === 3) return { error: `HTTP ${res.status} ${body?.code ?? ''}` };
    } catch (err) {
      if (attempt === 3) return { error: String(err.message ?? err) };
    }
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
  }
}

async function all(path) {
  const rows = [];
  for (let page = 1; ; page++) {
    const r = await get(`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`);
    if (r.error) return page === 1 ? { error: r.error } : rows;
    rows.push(...r.body);
    if (page >= r.pages) return rows;
  }
}

const save = (name, data) => writeFileSync(new URL(`${name}.json`, OUT), JSON.stringify(data, null, 1));
const count = (list, pick) => list.reduce((m, x) => ((m[pick(x)] = (m[pick(x)] ?? 0) + 1), m), {});
// Never print a secret: show only whether it is filled in.
const SECRET = /secret|password|pass$|token|salt|api_?key|private/i;
const show = (k, v) => (typeof v === 'string' && v && SECRET.test(k) ? `set (${v.length} chars)` : v);

const report = {};

const status = (await get('/system_status')).body;
save('system_status', status);
report.site = status && {
  wordpress: status.environment?.wp_version, woocommerce: status.environment?.version,
  theme: status.theme?.name, currency: status.settings?.currency,
};
report.active_plugins = status?.active_plugins?.map((p) => `${p.name} ${p.version}`);
report.inactive_plugins = status?.inactive_plugins?.map((p) => p.name);

const gateways = (await get('/payment_gateways')).body ?? [];
save('payment_gateways', gateways);
report.payments = gateways.filter((g) => g.enabled).map((g) => ({
  id: g.id, title: g.title,
  settings: Object.fromEntries(Object.entries(g.settings ?? {}).map(([k, s]) => [k, show(k, s.value)])),
}));
report.payments_switched_off = gateways.filter((g) => !g.enabled).map((g) => g.id);

const zones = (await get('/shipping/zones')).body ?? [];
for (const z of zones) {
  z.locations = (await get(`/shipping/zones/${z.id}/locations`)).body;
  z.methods = (await get(`/shipping/zones/${z.id}/methods`)).body;
}
save('shipping_zones', zones);
report.shipping = zones.map((z) => ({
  zone: z.name,
  methods: (z.methods ?? []).filter((m) => m.enabled).map((m) => ({
    method: m.method_title, title: m.title,
    cost: m.settings?.cost?.value, min_amount: m.settings?.min_amount?.value, requires: m.settings?.requires?.value,
  })),
}));

const groups = (await get('/settings')).body ?? [];
const settings = {};
for (const g of groups) settings[g.id] = (await get(`/settings/${g.id}`)).body;
save('settings', settings);
const opt = (group, id) => settings[group]?.find?.((o) => o.id === id)?.value;
report.store = {
  address: [opt('general', 'woocommerce_store_address'), opt('general', 'woocommerce_store_city'), opt('general', 'woocommerce_store_postcode'), opt('general', 'woocommerce_default_country')].filter(Boolean).join(', '),
  taxes_on: opt('general', 'woocommerce_calc_taxes'), coupons_on: opt('general', 'woocommerce_enable_coupons'),
  email_from_name: opt('email', 'woocommerce_email_from_name'), email_from_address: opt('email', 'woocommerce_email_from_address'),
  setting_groups: groups.map((g) => g.id),
};

const hooks = await all('/webhooks');
save('webhooks', hooks);
report.webhooks = Array.isArray(hooks) ? hooks.map((h) => `${h.name} | ${h.topic} | ${h.status} | ${new URL(h.delivery_url).host}`) : hooks;

const orders = await all('/orders?status=any&order=asc');
save('orders', orders);
if (Array.isArray(orders)) {
  const metaKeys = new Set(orders.flatMap((o) => (o.meta_data ?? []).map((m) => m.key)));
  const money = (list) => Math.round(list.reduce((s, o) => s + Number(o.total), 0));
  report.orders = {
    total: orders.length,
    first: orders[0] && `${orders[0].number} on ${orders[0].date_created}`,
    last: orders.at(-1) && `${orders.at(-1).number} on ${orders.at(-1).date_created}`,
    by_status: count(orders, (o) => o.status),
    by_payment: count(orders, (o) => o.payment_method_title || o.payment_method || 'none'),
    rupees_completed: money(orders.filter((o) => o.status === 'completed')),
    rupees_processing: money(orders.filter((o) => o.status === 'processing')),
    guest_orders: orders.filter((o) => !o.customer_id).length,
    unique_buyer_emails: new Set(orders.map((o) => o.billing?.email?.toLowerCase()).filter(Boolean)).size,
    oldest_processing: orders.find((o) => o.status === 'processing')?.date_created,
    extra_fields_on_orders: [...metaKeys].filter((k) => !k.startsWith('_wp')),
  };
} else report.orders = orders;

const customers = await all('/customers?role=all');
save('customers', customers);
report.customers = Array.isArray(customers) ? { registered: customers.length } : customers;

const coupons = await all('/coupons');
save('coupons', coupons);
report.coupons = Array.isArray(coupons)
  ? coupons.map((c) => `${c.code} | ${c.discount_type} ${c.amount} | used ${c.usage_count} | expires ${c.date_expires ?? 'never'} | ${c.status}`)
  : coupons;

const reviews = await all('/products/reviews?status=all');
save('reviews', reviews);
report.reviews = Array.isArray(reviews)
  ? { total: reviews.length, by_status: count(reviews, (r) => r.status), verified: reviews.filter((r) => r.verified).length, by_rating: count(reviews, (r) => r.rating) }
  : reviews;

const products = await all('/products?status=any');
save('products', products);
report.products = Array.isArray(products)
  ? {
      total: products.length, by_status: count(products, (p) => p.status),
      best_sellers: [...products].sort((a, b) => b.total_sales - a.total_sales).slice(0, 10).map((p) => `${p.name} (${p.total_sales})`),
    }
  : products;

save('_summary', report);
console.log(JSON.stringify(report, null, 1));
