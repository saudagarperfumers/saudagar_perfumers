// The one email design: brand header, message, order details, signature fragrances, footer. No imports, so the admin
// preview (src/admin/pages/EmailsPage.tsx) shows exactly what the email function sends.
// Tables and inline styles on purpose: mail apps ignore most other CSS.

export interface EmailContent {
  subject: string;
  preheader: string;
  heading: string;
  /** Plain text; an empty line starts a new paragraph. */
  body: string;
  button_label: string;
  button_path: string;
  button2_label: string;
  button2_path: string;
  show_products: boolean;
}

export interface EmailBrand {
  name?: string;
  address?: string;
  support_email?: string;
  support_phone?: string;
  whatsapp?: string;
  instagram?: string;
  youtube?: string;
}

export interface EmailProduct {
  name: string;
  slug: string;
  price: number | string;
  image: string;
}

/** The free sample rule, from Admin → Settings → Free samples. */
export interface EmailSamples {
  perMl: number;
  sizeMl: number;
  /** Most per order */
  max: number;
}

export interface EmailOrder {
  order_number: string;
  payment_method: string;
  total: number | string;
  courier_name?: string | null;
  tracking_number?: string | null;
  tracking_url?: string | null;
  items: { product_name: string; variant_label?: string | null; qty: number; line_total: number | string; line_type: string }[];
}

export interface EmailInput {
  content: EmailContent;
  brand: EmailBrand;
  /** https://saudagarperfumers.in, no slash at the end */
  siteUrl: string;
  logo: string;
  products: EmailProduct[];
  /** Shown with the signature fragrances; null when free samples are switched off. */
  samples?: EmailSamples | null;
  toName?: string | null;
  order?: EmailOrder | null;
  /** Replaces the first button's link (password reset, a customer's own order page). */
  buttonUrl?: string;
  unsubscribeUrl?: string;
}

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const url = (v: string) => (/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)[:/]|mailto:|tel:)/i.test(v) ? esc(v) : '#');
const inr = (v: number | string) => `₹${Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const profile = (v: string, site: string) => (/^https:\/\//i.test(v) ? v : `https://www.${site}.com/${v.replace(/^@/, site === 'youtube' ? '@' : '')}`);

const SANS = "font-family:'Helvetica Neue',Helvetica,Arial,sans-serif";
const SERIF = "font-family:Georgia,'Times New Roman',serif";
const INK = '#1A1A1A';
const SOFT = '#555555';
const GOLD = '#B8923A';
const LINE = '#E6DFD0';

/** First name for "Hello …": skipped when it is not plainly a name (an email, a number, one letter). */
function firstName(name?: string | null): string {
  const first = (name ?? '').trim().split(/\s+/)[0] ?? '';
  return /^[\p{L}\p{M}.'-]{2,30}$/u.test(first) ? first[0].toUpperCase() + first.slice(1) : '';
}

const paragraphs = (body: string) => body.replace(/\r\n/g, '\n').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

function button(label: string, href: string, primary: boolean): string {
  const look = primary ? `background:${INK};color:#FFFFFF;border:1px solid ${INK}` : `background:#FFFFFF;color:${INK};border:1px solid ${INK}`;
  return `<a href="${url(href)}" style="${SANS};display:inline-block;margin:0 8px 10px 0;padding:14px 26px;font-size:15px;font-weight:bold;text-decoration:none;${look}">${esc(label)}</a>`;
}

function orderBlock(o: EmailOrder): string {
  const row = (l: string, r: string, strong = false) =>
    `<tr><td style="${SANS};padding:9px 0;font-size:14px;line-height:20px;color:${INK};border-top:1px solid ${LINE};${strong ? 'font-weight:bold' : ''}">${l}</td><td align="right" valign="top" style="${SANS};padding:9px 0 9px 16px;font-size:14px;line-height:20px;color:${INK};border-top:1px solid ${LINE};white-space:nowrap;${strong ? 'font-weight:bold' : ''}">${r}</td></tr>`;
  const items = o.items
    .map((i) => row(`${esc(i.product_name)}<br><span style="color:${SOFT};font-size:13px">${esc([i.variant_label, `Qty ${i.qty}`].filter(Boolean).join(', '))}</span>`, i.line_type === 'sample' ? 'Free' : inr(i.line_total)))
    .join('');
  const tracking = o.tracking_number
    ? `<p style="${SANS};margin:0 0 14px;font-size:14px;line-height:22px;color:${INK}">${o.courier_name ? `Courier: <b>${esc(o.courier_name)}</b><br>` : ''}Tracking number: ${o.tracking_url ? `<a href="${url(o.tracking_url)}" style="color:${INK};font-weight:bold">${esc(o.tracking_number)}</a>` : `<b>${esc(o.tracking_number)}</b>`}</p>`
    : '';
  return `<tr><td style="padding:4px 32px 24px" class="pad"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF8F4;border:1px solid ${LINE}"><tr><td style="padding:20px">
<p style="${SERIF};margin:0 0 12px;font-size:18px;line-height:24px;color:${INK}">Order ${esc(o.order_number)}</p>${tracking}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items}${row(o.payment_method === 'COD' ? 'Total (cash on delivery)' : 'Total', inr(o.total), true)}</table></td></tr></table></td></tr>`;
}

function productGrid(products: EmailProduct[], site: string): string {
  const cell = (p?: EmailProduct) =>
    p
      ? `<td width="50%" valign="top" align="center" style="padding:8px"><a href="${url(`${site}/product/${encodeURIComponent(p.slug)}/`)}" style="text-decoration:none;color:${INK}"><img src="${url(p.image)}" width="252" alt="${esc(p.name)}" style="display:block;width:100%;max-width:252px;height:auto;border:1px solid ${LINE}"><span style="${SERIF};display:block;padding:12px 0 2px;font-size:17px;line-height:22px;color:${INK}">${esc(p.name)}</span><span style="${SANS};display:block;font-size:14px;line-height:20px;color:${SOFT}">From ${inr(p.price)}</span></a></td>`
      : '<td width="50%"></td>';
  let rows = '';
  for (let i = 0; i < products.length; i += 2) rows += `<tr>${cell(products[i])}${cell(products[i + 1])}</tr>`;
  return `<tr><td style="padding:28px 24px 24px;border-top:1px solid ${LINE}"><p style="${SERIF};margin:0 0 12px;text-align:center;font-size:21px;line-height:28px;color:${INK}">Our signature fragrances</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table></td></tr>`;
}

/** The samples.* settings as the email shows them; null when the offer is off. */
export function samplesFrom(s: Record<string, unknown>): EmailSamples | null {
  const [perMl, sizeMl, max] = [Number(s['samples.ml_per_sample']), Number(s['samples.sample_size_ml']), Number(s['samples.max_per_order'] ?? 0)];
  return s['samples.enabled'] === true && perMl > 0 && sizeMl > 0 && max > 0 ? { perMl, sizeMl, max } : null;
}

const sampleWords = (s: EmailSamples) => ({
  title: 'Choose your own free samples',
  offer: `Every ${s.perMl} ml of perfume you buy earns a free ${s.sizeMl} ml sample. You pick the scent.`,
  examples: [1, 2, 4].filter((n) => n <= s.max).map((n) => ({ buy: `${n * s.perMl} ml`, get: `${n} free sample${n === 1 ? '' : 's'}` })),
  how: `Add your perfumes to the bag, then choose your samples there. Up to ${s.max} in one order.`,
});

function samplesBlock(s: EmailSamples, site: string): string {
  const w = sampleWords(s);
  const cells = w.examples
    .map((e, i) => `<td width="${Math.floor(100 / w.examples.length)}%" align="center" style="padding:14px 6px;${i ? `border-left:1px solid ${LINE}` : ''}"><span style="${SERIF};display:block;font-size:22px;line-height:28px;color:${INK}">${e.buy}</span><span style="${SANS};display:block;font-size:13px;line-height:20px;color:${SOFT}">${e.get}</span></td>`)
    .join('');
  return `<tr><td class="pad" style="padding:8px 32px 32px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF8F4;border:1px solid ${GOLD}"><tr><td align="center" style="padding:26px 20px 18px">
<p style="${SERIF};margin:0 0 8px;font-size:23px;line-height:30px;color:${INK}">${w.title}</p>
<p style="${SANS};margin:0 0 18px;font-size:15px;line-height:24px;color:#333333">${w.offer}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border:1px solid ${LINE}"><tr>${cells}</tr></table>
<p style="${SANS};margin:16px 0 18px;font-size:14px;line-height:22px;color:${SOFT}">${w.how}</p>
${button('Choose your perfumes', `${site}/shop/`, false)}</td></tr></table></td></tr>`;
}

/** Everything a mail app needs: subject, HTML and the plain-text version. */
export function renderEmail(input: EmailInput): { subject: string; html: string; text: string } {
  const { content: c, brand, order, unsubscribeUrl } = input;
  const site = input.siteUrl.replace(/\/+$/, '');
  const name = brand.name || 'Saudagar Perfumers';
  const hello = firstName(input.toName);
  const body = [...(hello ? [`Hello ${hello},`] : []), ...paragraphs(c.body)];
  const products = c.show_products ? input.products.slice(0, 4) : [];
  const samples = c.show_products && input.samples ? input.samples : null;
  const subject = (order ? `${c.subject} (${order.order_number})` : c.subject).replace(/[\r\n]+/g, ' ').trim();
  const buttons = [
    c.button_label && { label: c.button_label, href: input.buttonUrl ?? `${site}${c.button_path}` },
    c.button2_label && { label: c.button2_label, href: `${site}${c.button2_path}` },
  ].filter(Boolean) as { label: string; href: string }[];

  const wa = (brand.whatsapp ?? '').replace(/\D/g, '');
  const contact = [
    brand.support_phone && { label: brand.support_phone, href: `tel:${brand.support_phone.replace(/[^\d+]/g, '')}` },
    wa && { label: 'WhatsApp', href: `https://wa.me/${wa}` },
    brand.support_email && { label: brand.support_email, href: `mailto:${brand.support_email}` },
  ].filter(Boolean) as { label: string; href: string }[];
  const social = [
    { label: 'Website', href: `${site}/` },
    brand.instagram && { label: 'Instagram', href: profile(brand.instagram, 'instagram') },
    brand.youtube && { label: 'YouTube', href: profile(brand.youtube, 'youtube') },
  ].filter(Boolean) as { label: string; href: string }[];
  const links = (list: { label: string; href: string }[]) =>
    list.map((l) => `<a href="${url(l.href)}" style="color:#E9D9AE;text-decoration:none;white-space:nowrap">${esc(l.label)}</a>`).join('<span style="color:#77715F">&nbsp; | &nbsp;</span>');

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(subject)}</title>
<style>@media (max-width:520px){.pad{padding-left:20px!important;padding-right:20px!important}}</style></head>
<body style="margin:0;padding:0;background:#F1EEE7">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(c.preheader)}${'&nbsp;&zwnj;'.repeat(60)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F1EEE7"><tr><td align="center" style="padding:24px 10px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FFFFFF">
<tr><td align="center" style="background:#141414;padding:26px 24px;border-bottom:3px solid ${GOLD}"><a href="${url(`${site}/`)}"><img src="${url(input.logo)}" width="260" alt="${esc(name)}" style="${SERIF};display:block;width:260px;max-width:100%;height:auto;border:0;color:#E9D9AE;font-size:22px"></a></td></tr>
<tr><td class="pad" style="padding:36px 32px 20px">
${c.heading ? `<h1 style="${SERIF};margin:0 0 18px;font-size:28px;line-height:36px;font-weight:normal;color:${INK}">${esc(c.heading)}</h1>` : ''}
${body.map((p) => `<p style="${SANS};margin:0 0 16px;font-size:16px;line-height:26px;color:#333333">${esc(p).replace(/\n/g, '<br>')}</p>`).join('\n')}
${buttons.length ? `<div style="padding-top:8px">${buttons.map((b, i) => button(b.label, b.href, i === 0)).join('')}</div>` : ''}
</td></tr>
${order ? orderBlock(order) : ''}
${samples ? samplesBlock(samples, site) : ''}
${products.length ? productGrid(products, site) : ''}
<tr><td align="center" class="pad" style="background:#141414;padding:28px 32px;${SANS};font-size:13px;line-height:22px;color:#CFC8B8">
<img src="${url(input.logo)}" width="150" alt="${esc(name)}" style="${SERIF};display:block;margin:0 auto 12px;width:150px;height:auto;border:0;color:#E9D9AE;font-size:17px">
${brand.address ? `<p style="margin:0 0 14px">${esc(brand.address)}</p>` : ''}
<p style="margin:0 0 6px">${links(contact)}</p>
<p style="margin:0">${links(social)}</p>
${unsubscribeUrl ? `<p style="margin:18px 0 0;padding-top:16px;border-top:1px solid #35322A;font-size:12px;line-height:20px">You are receiving this because you shopped or signed up with ${esc(name)}. <a href="${url(unsubscribeUrl)}" style="color:#E9D9AE">Unsubscribe</a></p>` : ''}
</td></tr></table></td></tr></table></body></html>`;

  const text = [
    c.heading,
    ...body,
    ...buttons.map((b) => `${b.label}: ${b.href}`),
    order &&
      [
        `Order ${order.order_number}`,
        order.tracking_number && `Tracking number: ${order.tracking_number}${order.courier_name ? ` (${order.courier_name})` : ''}`,
        order.tracking_url,
        ...order.items.map((i) => `${i.product_name}${i.variant_label ? `, ${i.variant_label}` : ''} x ${i.qty}: ${i.line_type === 'sample' ? 'Free' : inr(i.line_total)}`),
        `Total: ${inr(order.total)}`,
      ]
        .filter(Boolean)
        .join('\n'),
    samples && [sampleWords(samples).title, sampleWords(samples).offer, sampleWords(samples).how, `Choose your perfumes: ${site}/shop/`].join('\n'),
    products.length && ['Our signature fragrances', ...products.map((p) => `${p.name}, from ${inr(p.price)}: ${site}/product/${encodeURIComponent(p.slug)}/`)].join('\n'),
    [name, brand.address, ...contact.map((l) => l.label), `${site}/`].filter(Boolean).join('\n'),
    unsubscribeUrl && `Unsubscribe: ${unsubscribeUrl}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  return { subject, html, text };
}
