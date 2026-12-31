import { describe, expect, it } from 'vitest';
import { renderEmail, samplesFrom, type EmailInput } from '../../../supabase/functions/_shared/email';
import { campaignDays, parseRamp } from './plan';

const base: EmailInput = {
  content: { subject: 'Hello', preheader: '', heading: 'Hi', body: 'One\n\nTwo', button_label: 'Shop', button_path: '/shop/', button2_label: '', button2_path: '/', show_products: true },
  brand: { name: 'Saudagar Perfumers', address: 'Anakapalle', support_email: 'shop@mail.in', support_phone: '+91 81216 03164', whatsapp: '918121603164' },
  siteUrl: 'https://shop.in/',
  logo: 'https://shop.in/logo.png',
  products: [{ name: 'Black Code', slug: 'black-code', price: '799.00', image: 'https://shop.in/b.jpg' }],
};

describe('renderEmail', () => {
  it('carries the logo, the buttons, the signature fragrances and the footer', () => {
    const { html, text } = renderEmail(base);
    for (const part of ['https://shop.in/logo.png', 'href="https://shop.in/shop/"', 'Black Code', 'From ₹799', 'https://wa.me/918121603164', 'mailto:shop@mail.in', 'Anakapalle']) expect(html).toContain(part);
    expect(text).toContain('Shop: https://shop.in/shop/');
  });
  it('states the free sample rule from the settings, only while the offer is on and in emails that show products', () => {
    const settings = { 'samples.enabled': true, 'samples.ml_per_sample': 50, 'samples.sample_size_ml': 5, 'samples.max_per_order': 2 };
    const { html, text } = renderEmail({ ...base, samples: samplesFrom(settings) });
    for (const part of ['Every 50 ml of perfume you buy earns a free 5 ml sample', 'Up to 2 in one order']) {
      expect(html).toContain(part);
      expect(text).toContain(part);
    }
    expect(html).toContain('2 free samples');
    expect(html).not.toContain('4 free samples');
    const off = samplesFrom({ ...settings, 'samples.enabled': false });
    expect(off).toBeNull();
    expect(renderEmail({ ...base, samples: off }).html).not.toContain('free samples');
    expect(renderEmail({ ...base, content: { ...base.content, show_products: false }, samples: samplesFrom(settings) }).html).not.toContain('free samples');
  });
  it('never lets a name, an order or a link become HTML', () => {
    const { html } = renderEmail({
      ...base,
      toName: '<img src=x>',
      content: { ...base.content, body: '<script>x</script>' },
      order: { order_number: '"><b>', payment_method: 'COD', total: 1, tracking_number: 'T1', tracking_url: 'javascript:alert(1)', items: [{ product_name: '<i>', qty: 1, line_total: 1, line_type: 'item' }] },
    });
    expect(html).not.toMatch(/<script>x|<img src=x|"><b>|<i>|javascript:/);
  });
  it('greets by first name only when it is plainly a name', () => {
    expect(renderEmail({ ...base, toName: 'asha rao' }).text).toContain('Hello Asha,');
    for (const toName of ['9876543210', 'a@b.in', '', null]) expect(renderEmail({ ...base, toName }).text).not.toContain('Hello');
  });
  it('puts the order number in the subject and keeps it on one line', () => {
    const order = { order_number: 'SP-1', payment_method: 'COD', total: 1, items: [] };
    expect(renderEmail({ ...base, order, content: { ...base.content, subject: 'Your\r\nBcc: x order' } }).subject).toBe('Your Bcc: x order (SP-1)');
  });
  it('shows Unsubscribe only where it belongs', () => {
    expect(renderEmail(base).html).not.toContain('Unsubscribe');
    expect(renderEmail({ ...base, unsubscribeUrl: 'https://shop.in/unsubscribe/?u=1' }).html).toContain('https://shop.in/unsubscribe/?u=1');
  });
});

describe('campaign plan', () => {
  it('reads the emails per day', () => {
    expect(parseRamp('50, 100,200')).toEqual([50, 100, 200]);
    for (const bad of ['', '0', '401', '50,', '50 100', 'ten', '1.5', '-5']) expect(parseRamp(bad)).toBeNull();
  });
  it('counts the days; the last number repeats', () => {
    expect(campaignDays(2000, [50, 100, 200, 300, 350, 400])).toBe(8);
    expect(campaignDays(0, [50])).toBe(0);
  });
});
