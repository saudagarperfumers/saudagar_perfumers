// Moves the old WooCommerce shop's customers and paid orders into the new store, from the copy that
// woo-pull.mjs saved in scripts/old-site/out/woo/. Run pull + import again right before the domain switch.
//   node --env-file=.env.local scripts/old-site/woo-import.mjs --dry              plan and counts only, writes nothing
//   node --env-file=.env.local scripts/old-site/woo-import.mjs                    move what is not moved yet
//   node --env-file=.env.local scripts/old-site/woo-import.mjs --check            compare old shop and new store
//   node --env-file=.env.local scripts/old-site/woo-import.mjs --rollback <batch>  undo one run
// How it stays safe (see docs/OLD_SITE_MOVE.md): every moved row is recorded old id → new id with its batch in
// app_private.old_site_ids, so re-runs skip it and a batch can be undone; orders go in 200 per transaction, each
// all-or-nothing; the new-order side effects skip rows marked `set local app.importing` (no trigger is switched off);
// sales counts are backed up before writing; the run ends with a reconciliation that fails on any mismatch.
// Owner decisions (2026-12-09): every account comes over with no password (customers use "Forgot password" once),
// no welcome code for them; only paid orders come over; "Processing" orders from the last 30 days stay open,
// older ones come in as Delivered with a note; old sales count toward Best selling.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { env, mgmt, runSql } from '../lib/mgmt.mjs';

const DRY = process.argv.includes('--dry');
const CHECK = process.argv.includes('--check');
const ROLLBACK = process.argv.includes('--rollback') ? process.argv[process.argv.indexOf('--rollback') + 1] : null;
const BATCH = `move-${new Date().toISOString().slice(0, 19)}`;
const load = (name) => JSON.parse(readFileSync(new URL(`./out/woo/${name}.json`, import.meta.url), 'utf8'));
const wooOrders = load('orders');
const wooCustomers = load('customers').filter((c) => c.role === 'customer');
const wooSlug = new Map(load('products').map((p) => [p.id, p.slug]));

const STATES = {
  AN: 'Andaman and Nicobar Islands', AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh', AS: 'Assam', BR: 'Bihar', CH: 'Chandigarh',
  CT: 'Chhattisgarh', CG: 'Chhattisgarh', DN: 'Dadra and Nagar Haveli and Daman and Diu', DD: 'Dadra and Nagar Haveli and Daman and Diu',
  DL: 'Delhi', GA: 'Goa', GJ: 'Gujarat', HR: 'Haryana', HP: 'Himachal Pradesh', JK: 'Jammu and Kashmir', JH: 'Jharkhand',
  KA: 'Karnataka', KL: 'Kerala', LA: 'Ladakh', LD: 'Lakshadweep', MP: 'Madhya Pradesh', MH: 'Maharashtra', MN: 'Manipur',
  ML: 'Meghalaya', MZ: 'Mizoram', NL: 'Nagaland', OR: 'Odisha', OD: 'Odisha', PY: 'Puducherry', PB: 'Punjab', RJ: 'Rajasthan',
  SK: 'Sikkim', TN: 'Tamil Nadu', TS: 'Telangana', TG: 'Telangana', TR: 'Tripura', UP: 'Uttar Pradesh', UK: 'Uttarakhand',
  UT: 'Uttarakhand', WB: 'West Bengal',
};
const state = (code) => STATES[code] ?? code ?? '';
const phone10 = (raw) => {
  const d = String(raw ?? '').replace(/\D/g, '').replace(/^(?:91|0)(?=[6-9]\d{9}$)/, '');
  return /^[6-9]\d{9}$/.test(d) ? d : null;
};
const at = (gmt) => (gmt ? `${gmt}Z` : null); // WooCommerce *_gmt dates carry no zone
const fullName = (a) => `${a?.first_name ?? ''} ${a?.last_name ?? ''}`.replace(/\s+/g, ' ').trim();
const key = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
console.assert(phone10('+91 98765 43210') === '9876543210' && phone10('09876543210') === '9876543210' && phone10('12345') === null);

// ---- the new store's catalog, to point old order lines at today's products and sizes
const catalog = await runSql(`
  select p.id, p.slug, p.name, p.hsn_code, p.gst_rate,
    (select m.url from public.product_media m where m.product_id = p.id and m.kind = 'image' order by m.position limit 1) as image,
    coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'size_ml', v.size_ml, 'label', v.label, 'sku', v.sku, 'kind', v.kind, 'purpose', v.purpose))
              from public.product_variants v where v.product_id = p.id), '[]'::jsonb) as variants
  from public.products p`);
const bySlug = new Map(catalog.map((p) => [p.slug, p]));
const byName = new Map(catalog.map((p) => [key(p.name), p]));
// Old addresses that now live under another product (the merged duplicates and renames in vercel.json).
const moved = Object.fromEntries(
  JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8')).redirects
    .filter((r) => /^\/product\/[^:/]+\/?$/.test(r.source) && r.destination.startsWith('/product/'))
    .map((r) => [r.source.replace(/^\/product\/|\/$/g, ''), r.destination.replace(/^\/product\/|\/$/g, '')]),
);

// Old spellings on deleted products' order lines → today's product address.
const ALIAS = { imagination: 'imagination', aventus: 'creed-aventus', faakhir: 'fabhir', alluri: 'alluri', savage: 'sauvage' };
const unmatched = new Map();
function line(item, position) {
  const slug = wooSlug.get(item.product_id);
  const base = key((item.parent_name || item.name).replace(/\s*-\s*\d+\s*ml$/i, '')); // old line names carry " - 30ml"
  const product = bySlug.get(slug) ?? bySlug.get(moved[slug]) ?? byName.get(base) ?? bySlug.get(ALIAS[base]);
  const sizeText = item.meta_data.find((m) => /size/i.test(m.key))?.display_value ?? '';
  const ml = Number(String(sizeText).match(/(\d+(?:\.\d+)?)\s*ml/i)?.[1] ?? NaN);
  const sizes = (product?.variants ?? []).filter((v) => v.kind !== 'sample' && !v.purpose);
  const variant = sizes.find((v) => Number(v.size_ml) === ml) ?? (sizes.length === 1 ? sizes[0] : null);
  if (!product) unmatched.set(item.parent_name || item.name, (unmatched.get(item.parent_name || item.name) ?? 0) + item.quantity);
  const lineTotal = Number(item.subtotal);
  return {
    product_id: product?.id ?? null, variant_id: variant?.id ?? null,
    product_name: product?.name ?? (item.parent_name || item.name), product_slug: product?.slug ?? null,
    variant_label: variant?.label ?? (sizeText || null), sku: variant?.sku ?? null,
    size_ml: variant?.size_ml ?? (Number.isFinite(ml) ? ml : null), image_url: product?.image ?? null,
    qty: item.quantity, unit_price: Math.round((lineTotal / item.quantity) * 100) / 100, line_total: lineTotal,
    hsn_code: product?.hsn_code ?? null, gst_rate: product?.gst_rate ?? null, position,
  };
}

// ---- which orders come over, and in what state
const cutoff = Date.now() - 30 * 24 * 3600 * 1000;
const paid = wooOrders.filter((o) => o.status === 'completed' || o.status === 'processing' || (o.status === 'cancelled' && o.date_paid));
function order(o) {
  const courier = /^[A-Z_]+$/.test(o.customer_note ?? '') ? o.customer_note : null; // Delhivery's app writes its status here
  const notes = [`Moved from the old website (order ${o.number}).`];
  if (courier) notes.push(`Last Delhivery status there: ${courier.replaceAll('_', ' ').toLowerCase()}.`);
  const done = at(o.date_completed_gmt) ?? at(o.date_modified_gmt);
  const refunded = (o.refunds ?? []).reduce((s, r) => s + Math.abs(Number(r.total)), 0);
  const t = { status: 'DELIVERED', delivered_at: null, rto_at: null, cancelled_at: null };
  if (o.status === 'cancelled') {
    Object.assign(t, { status: 'CANCELLED', cancelled_at: at(o.date_modified_gmt) });
    if (!refunded) notes.push('Cancelled there after payment. No refund was recorded on the old website: check Razorpay.');
  } else if (courier === 'RETURNED_TO_ORIGIN' || courier === 'RETURNING_TO_ORIGIN') {
    Object.assign(t, { status: 'RTO', rto_at: done });
  } else if (o.status === 'completed') {
    t.delivered_at = done;
  } else if (Date.parse(at(o.date_created_gmt)) >= cutoff) {
    t.status = 'PENDING';
  } else {
    t.delivered_at = done;
    notes.push("Was still 'Processing' on the old website, so it was marked Delivered when moved. Check Delhivery if unsure.");
  }
  const a = o.shipping?.address_1 ? o.shipping : o.billing;
  const name = fullName(o.billing) || fullName(a);
  const pincode = String(a.postcode ?? '').replace(/\s/g, '');
  const items = o.line_items.map((it, i) => line(it, i));
  return {
    old_id: o.id, order_number: o.number, wc_customer: o.customer_id, email: (o.billing.email ?? '').toLowerCase() || null, ...t,
    payment_status: refunded >= Number(o.total) && refunded > 0 ? 'REFUNDED' : refunded > 0 ? 'PARTIALLY_REFUNDED' : 'PAID',
    subtotal: items.reduce((s, i) => s + i.line_total, 0), discount: Number(o.discount_total), shipping_fee: Number(o.shipping_total),
    total: Number(o.total), amount_refunded: refunded,
    coupon_code: o.coupon_lines.map((c) => c.code).join(', ') || null,
    note: o.customer_note && !courier ? o.customer_note : null, admin_note: notes.join(' '),
    customer_name: name || null, customer_phone: phone10(o.billing.phone) ?? (o.billing.phone || null),
    shipping_address: {
      label: 'Home', full_name: fullName(a) || name, phone: phone10(a.phone || o.billing.phone) ?? (a.phone || o.billing.phone || ''),
      line1: a.address_1 ?? '', line2: a.address_2 || null, landmark: null, city: a.city ?? '', state: state(a.state), pincode,
    },
    ship_pincode: pincode, ship_state: state(a.state), ship_city: a.city || null,
    razorpay_payment_id: o.transaction_id || null, paid_at: at(o.date_paid_gmt),
    created_at: at(o.date_created_gmt), updated_at: at(o.date_modified_gmt) ?? at(o.date_created_gmt), items,
  };
}
const planned = paid.map(order);
// Moved while still open there, and settled there since. "Still processing" is no news, so those stay as they are here.
const settledThere = new Set(paid.filter((o) => o.status !== 'processing').map((o) => o.id));
const openHere = async () => {
  const open = new Set((await runSql(`select m.old_id from app_private.old_site_ids m join public.orders o on o.id = m.new_id
    where m.kind = 'order' and o.status = 'PENDING'`)).map((r) => Number(r.old_id)));
  return planned.filter((o) => open.has(o.old_id) && settledThere.has(o.old_id));
};

const json = (v) => {
  const s = JSON.stringify(v);
  if (s.includes('$woo$')) throw new Error('Unexpected $woo$ in data');
  return `$woo$${s}$woo$::jsonb`;
};
const lit = (s) => `'${String(s).replaceAll("'", "''")}'`;

// Old shop vs new store, through the id map. The move is done only when every line agrees.
async function reconcile() {
  const [got] = await runSql(`select
    (select count(*) from app_private.old_site_ids m join public.orders o on o.id = m.new_id where m.kind = 'order')::int as orders,
    (select count(*) from app_private.old_site_ids m join public.order_items i on i.order_id = m.new_id where m.kind = 'order')::int as lines,
    (select round(coalesce(sum(o.total), 0))::int from app_private.old_site_ids m join public.orders o on o.id = m.new_id where m.kind = 'order') as rupees,
    (select count(*) from app_private.old_site_ids m join auth.users u on u.id = m.new_id where m.kind = 'customer')::int as accounts,
    (select count(*) from auth.users u where lower(u.email) in (select jsonb_array_elements_text(${json(wooCustomers.map((c) => c.email.toLowerCase()))}))
       and not exists (select 1 from app_private.old_site_ids m where m.kind = 'customer' and m.new_id = u.id))::int as had_account,
    (select count(*) from public.coupons c join app_private.old_site_ids m on m.kind = 'customer' and m.new_id = c.assigned_user_id
       where c.kind = 'welcome')::int as welcome_codes,
    (select count(*) from public.admin_notifications n join app_private.old_site_ids m on m.kind = 'order'
       and n.link = '/admin/orders/' || m.new_id)::int as alerts`);
  const behind = (await openHere()).length;
  const rows = [
    ['paid orders', planned.length, got.orders],
    ['order lines', planned.reduce((s, o) => s + o.items.length, 0), got.lines],
    ['rupees', Math.round(planned.reduce((s, o) => s + o.total, 0)), got.rupees],
    ['accounts (moved + already had one)', wooCustomers.length, got.accounts + got.had_account],
    ['welcome codes on moved accounts', 0, got.welcome_codes],
    ['admin alerts for moved orders', 0, got.alerts],
    ['open here but finished on the old shop', 0, behind],
  ].map(([check, old_shop, new_store]) => ({ check, old_shop, new_store, ok: old_shop === new_store }));
  console.table(rows);
  return rows.every((r) => r.ok);
}

const tally = planned.reduce((m, o) => ((m[o.status] = (m[o.status] ?? 0) + 1), m), {});
console.log(`Paid orders on the old shop: ${planned.length} of ${wooOrders.length} (the rest were never paid)`, tally);
console.log(`Order lines not matched to a product today (kept by name):`, Object.fromEntries(unmatched));
console.log(`Customer accounts on the old shop: ${wooCustomers.length}`);
if (CHECK) process.exit((await reconcile()) ? 0 : 1);

// ---- undo one run: its orders (and the sales they added), and its accounts that were never used on the new site
if (ROLLBACK) {
  const b = lit(ROLLBACK);
  console.log(`Undo ${ROLLBACK}:`, (await runSql(`select kind, count(*)::int from app_private.old_site_ids where batch = ${b} group by 1`)));
  if (DRY) process.exit(0);
  const sold = (col) => `
    update public.${col === 'variant_id' ? 'product_variants' : 'products'} t set units_sold = greatest(t.units_sold - s.q, 0)
    from (select i.${col} id, sum(i.qty) q from public.order_items i join public.orders o on o.id = i.order_id join b on b.new_id = o.id
          where o.status not in ('CANCELLED', 'RTO') and i.${col} is not null group by 1) s
    where t.id = s.id;`;
  await runSql(`
    begin;
    set local app.importing = 'on';
    set local app.derived_write = 'on';
    create temp table b on commit drop as select new_id from app_private.old_site_ids where kind = 'order' and batch = ${b};
    -- shortcut: takes back sales for moved orders not cancelled/returned now; one cancelled after the move may be off by its qty
    ${sold('variant_id')}
    ${sold('product_id')}
    delete from public.orders where id in (select new_id from b);
    delete from app_private.old_site_ids where kind = 'order' and batch = ${b};
    delete from auth.users u using app_private.old_site_ids m
    where m.kind = 'customer' and m.batch = ${b} and m.new_id = u.id
      and u.last_sign_in_at is null and not exists (select 1 from public.orders o where o.user_id = u.id);
    delete from app_private.old_site_ids m where m.kind = 'customer' and m.batch = ${b}
      and not exists (select 1 from auth.users u where u.id = m.new_id);
    commit;`);
  const kept = await runSql(`select count(*)::int n from app_private.old_site_ids where batch = ${b}`);
  console.log(kept[0].n ? `${kept[0].n} accounts kept: they were already used on the new site.` : `${ROLLBACK} fully undone.`);
  process.exit(0);
}
if (DRY) {
  console.log('Moved orders to update (finished there since):', (await openHere()).map((o) => `${o.order_number} → ${o.status}`));
  process.exit(0);
}
console.log(`Batch: ${BATCH}`);

// ---- 0. backup of the one thing a move changes in place (sales counts); everything else it only adds
mkdirSync(new URL('./out/backups/', import.meta.url), { recursive: true });
const [snap] = await runSql(`select jsonb_build_object(
  'products', (select jsonb_object_agg(id, units_sold) from public.products),
  'variants', (select jsonb_object_agg(id, units_sold) from public.product_variants)) as b`);
writeFileSync(new URL(`./out/backups/${BATCH.replaceAll(':', '-')}-units_sold.json`, import.meta.url), JSON.stringify(snap.b));

// ---- 1. customer accounts (no password: they set one with "Forgot password")
const keys = await mgmt(`/projects/${env('SUPABASE_PROJECT_REF')}/api-keys?reveal=true`);
const service = keys.find((k) => k.name === 'service_role')?.api_key;
if (!service) throw new Error('No service_role key returned by the Management API.');
// Also picks up accounts a stopped run created but did not record yet.
const recordAccounts = () => runSql(`insert into app_private.old_site_ids (kind, old_id, new_id, batch)
  select 'customer', (raw_app_meta_data ->> 'old_site_customer_id')::bigint, id, ${lit(BATCH)}
  from auth.users where raw_app_meta_data ? 'old_site_customer_id' on conflict do nothing`);
await recordAccounts();
const users = await runSql(`select lower(u.email) as email, m.old_id from auth.users u
  left join app_private.old_site_ids m on m.kind = 'customer' and m.new_id = u.id`);
const takenEmail = new Set(users.map((u) => u.email));
const movedCustomer = new Set(users.filter((u) => u.old_id).map((u) => Number(u.old_id)));
const toCreate = wooCustomers.filter((c) => c.email && !movedCustomer.has(c.id) && !takenEmail.has(c.email.toLowerCase()));
console.log(`Accounts to create: ${toCreate.length}`);

const failed = [];
for (let i = 0; i < toCreate.length; i += 8) {
  await Promise.all(toCreate.slice(i, i + 8).map(async (c) => {
    try {
      const res = await fetch(`${env('VITE_SUPABASE_URL')}/auth/v1/admin/users`, {
        method: 'POST',
        headers: { apikey: service, Authorization: `Bearer ${service}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          // app_metadata is the trusted record; the user_metadata copy is what the welcome-code trigger sees at insert (0047)
          email: c.email, email_confirm: true, app_metadata: { old_site_customer_id: c.id },
          user_metadata: { full_name: fullName(c) || fullName(c.billing) || null, phone: phone10(c.billing?.phone), old_site_customer_id: c.id },
        }),
      });
      if (!res.ok) failed.push(`${c.email}: ${(await res.text()).slice(0, 120)}`);
    } catch (err) {
      failed.push(`${c.email}: ${err.message}`); // a re-run retries it
    }
  }));
  if (i % 400 === 0) console.log(`  accounts ${i}/${toCreate.length}`);
}
await recordAccounts();
if (failed.length) console.log(`Accounts not created this run (${failed.length}), re-run to retry:`, failed.slice(0, 20));

// Only accounts this move made get old orders and addresses: their owner proves the email with "Forgot password".
const movedAccounts = await runSql(`select m.old_id, m.new_id, m.batch, lower(u.email) as email
  from app_private.old_site_ids m join auth.users u on u.id = m.new_id where m.kind = 'customer'`);
const userByWc = new Map(movedAccounts.map((u) => [Number(u.old_id), u.new_id]));
const userByEmail = new Map(movedAccounts.map((u) => [u.email, u.new_id]));
const newThisRun = new Set(movedAccounts.filter((u) => u.batch === BATCH).map((u) => u.new_id));

const addresses = wooCustomers.flatMap((c) => {
  const a = c.shipping?.address_1 ? c.shipping : c.billing;
  const row = {
    user_id: userByWc.get(c.id), full_name: fullName(a) || fullName(c), phone: phone10(a?.phone || c.billing?.phone),
    line1: a?.address_1?.trim(), line2: a?.address_2?.trim() || null, city: a?.city?.trim(), state: state(a?.state),
    pincode: String(a?.postcode ?? '').replace(/\s/g, ''),
  };
  const complete = row.full_name && row.phone && row.line1 && row.city && row.state && /^[1-9]\d{5}$/.test(row.pincode);
  return newThisRun.has(row.user_id) && complete ? [row] : [];
});
await runSql(`insert into public.addresses (user_id, full_name, phone, line1, line2, city, state, pincode)
  select a.user_id, a.full_name, a.phone, a.line1, a.line2, a.city, a.state, a.pincode
  from jsonb_to_recordset(${json(addresses)}) as a(user_id uuid, full_name text, phone text, line1 text, line2 text, city text, state text, pincode text)
  where not exists (select 1 from public.addresses x where x.user_id = a.user_id)`);
console.log(`Saved addresses: ${addresses.length} new accounts had a complete address`);

// ---- 2. orders: 200 per transaction, each all-or-nothing, recorded in the id map in the same transaction
const movedOrder = new Set((await runSql(`select old_id from app_private.old_site_ids where kind = 'order'`)).map((r) => Number(r.old_id)));
const rows = planned.filter((o) => !movedOrder.has(o.old_id))
  .map(({ wc_customer, email, ...o }) => ({ ...o, user_id: userByWc.get(wc_customer) ?? userByEmail.get(email) ?? null, customer_email: email }));
console.log(`Orders to move: ${rows.length}`);
for (let i = 0; i < rows.length; i += 200) {
  await runSql(`
    begin;
    set local app.importing = 'on';
    set local app.derived_write = 'on';
    create temp table w on commit drop as
      select * from jsonb_to_recordset(${json(rows.slice(i, i + 200))}) as x(
        old_id bigint, order_number text, user_id uuid, status text, payment_status text, subtotal numeric, discount numeric,
        shipping_fee numeric, total numeric, amount_refunded numeric, coupon_code text, note text, admin_note text, customer_name text,
        customer_email text, customer_phone text, shipping_address jsonb, ship_pincode text, ship_state text, ship_city text,
        razorpay_payment_id text, paid_at timestamptz, delivered_at timestamptz, rto_at timestamptz, cancelled_at timestamptz,
        created_at timestamptz, updated_at timestamptz, items jsonb);
    create temp table ins on commit drop as
      with i as (
        insert into public.orders (order_number, user_id, status, payment_method, payment_status, subtotal, discount, shipping_fee, total,
          amount_refunded, coupon_code, note, admin_note, customer_name, customer_email, customer_phone, shipping_address, ship_pincode,
          ship_state, ship_city, razorpay_payment_id, paid_at, delivered_at, rto_at, cancelled_at, cancelled_by, cancel_reason, created_at, updated_at)
        select order_number, user_id, status, 'ONLINE', payment_status, subtotal, discount, shipping_fee, total, amount_refunded, coupon_code,
          note, admin_note, customer_name, customer_email, customer_phone, shipping_address, ship_pincode, ship_state, ship_city,
          razorpay_payment_id, paid_at, delivered_at, rto_at, cancelled_at,
          case when status = 'CANCELLED' then 'admin' end, case when status = 'CANCELLED' then 'Cancelled on the old website' end,
          created_at, updated_at
        from w where not exists (select 1 from public.orders o where o.order_number = w.order_number)
        returning id, order_number, status)
      select * from i;
    insert into app_private.old_site_ids (kind, old_id, new_id, batch)
    select 'order', w.old_id, ins.id, ${lit(BATCH)} from ins join w using (order_number);
    insert into public.order_items (order_id, line_type, product_id, variant_id, product_name, product_slug, variant_label, sku, size_ml,
      image_url, qty, unit_price, line_total, hsn_code, gst_rate, position)
    select ins.id, 'item', it.product_id, it.variant_id, it.product_name, it.product_slug, it.variant_label, it.sku, it.size_ml,
      it.image_url, it.qty, it.unit_price, it.line_total, it.hsn_code, it.gst_rate, it.position
    from ins join w using (order_number)
    cross join lateral jsonb_to_recordset(w.items) as it(product_id uuid, variant_id uuid, product_name text, product_slug text,
      variant_label text, sku text, size_ml numeric, image_url text, qty int, unit_price numeric, line_total numeric, hsn_code text,
      gst_rate numeric, position int);
    update public.product_variants v set units_sold = v.units_sold + s.q
    from (select it.variant_id, sum(it.qty) q from public.order_items it join ins on ins.id = it.order_id
          where ins.status in ('DELIVERED', 'PENDING') and it.variant_id is not null group by 1) s
    where v.id = s.variant_id;
    update public.products p set units_sold = p.units_sold + s.q
    from (select it.product_id, sum(it.qty) q from public.order_items it join ins on ins.id = it.order_id
          where ins.status in ('DELIVERED', 'PENDING') and it.product_id is not null group by 1) s
    where p.id = s.product_id;
    commit;`);
  console.log(`  orders ${Math.min(i + 200, rows.length)}/${rows.length}`);
}

// ---- 3. orders moved earlier while open, finished on the old shop since. Only orders still PENDING here are touched.
// Cancelling a PAID order here refunds it through Razorpay (orders_refund_on_cancel), so the status changes while the
// order reads unpaid and the payment is put back after; if a refund was still asked for, the whole update is undone.
const settled = (await openHere()).map((o) => ({ ...o, items: undefined, admin_note: `Updated from the old website: now ${o.status.toLowerCase()} there. ${o.admin_note.replace(/^Moved from the old website \(order [^)]*\)\.\s*/, '')}`.trim() }));
console.log(`Moved orders to update: ${settled.length}`);
if (settled.length) {
  const before = await runSql(`select to_jsonb(o) as o from public.orders o where o.order_number in (select jsonb_array_elements_text(${json(settled.map((o) => o.order_number))}))`);
  writeFileSync(new URL(`./out/backups/${BATCH.replaceAll(':', '-')}-orders-before-update.json`, import.meta.url), JSON.stringify(before));
  await runSql(`
    begin;
    set local app.importing = 'on';
    set local app.derived_write = 'on';
    set local app.order_write = 'on';
    create temp table s on commit drop as
      select o.id, w.* from jsonb_to_recordset(${json(settled)}) as w(old_id bigint, status text, payment_status text, amount_refunded numeric,
        admin_note text, delivered_at timestamptz, rto_at timestamptz, cancelled_at timestamptz)
      join app_private.old_site_ids m on m.kind = 'order' and m.old_id = w.old_id
      join public.orders o on o.id = m.new_id where o.status = 'PENDING' for update of o;
    update public.orders o set status = s.status, payment_status = 'PENDING', delivered_at = s.delivered_at, rto_at = s.rto_at,
      cancelled_at = s.cancelled_at, cancelled_by = case when s.status = 'CANCELLED' then 'admin' end,
      cancel_reason = case when s.status = 'CANCELLED' then 'Cancelled on the old website' end,
      admin_note = concat_ws(' ', o.admin_note, s.admin_note)
    from s where o.id = s.id;
    update public.orders o set payment_status = s.payment_status, amount_refunded = s.amount_refunded from s where o.id = s.id;
    update public.product_variants v set units_sold = greatest(v.units_sold - x.q, 0)
    from (select i.variant_id, sum(i.qty) q from public.order_items i join s on s.id = i.order_id
          where s.status in ('CANCELLED', 'RTO') and i.variant_id is not null group by 1) x where v.id = x.variant_id;
    update public.products p set units_sold = greatest(p.units_sold - x.q, 0)
    from (select i.product_id, sum(i.qty) q from public.order_items i join s on s.id = i.order_id
          where s.status in ('CANCELLED', 'RTO') and i.product_id is not null group by 1) x where p.id = x.product_id;
    do $$ begin
      if exists (select 1 from public.admin_notifications n join s on n.link = '/admin/orders/' || s.id) then
        raise exception 'A refund or alert was triggered for a moved order; nothing was changed.';
      end if;
    end $$;
    commit;`);
}

// ---- 4. reconcile: stop with an error unless the old shop and the new store agree
if (!(await reconcile())) {
  console.error(`MISMATCH. Investigate, then re-run (it continues where it stopped) or undo with --rollback ${BATCH}`);
  process.exit(1);
}
console.log(`Move complete and reconciled. Batch ${BATCH}.`);
