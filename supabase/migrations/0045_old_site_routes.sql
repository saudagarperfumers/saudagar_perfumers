-- 0045_old_site_routes: the shop takes the old WooCommerce site's addresses (saudagarperfumers.in), so every old
-- link and Google result opens the same page: page, category and product links go back to the old site's, and
-- every saved menu, footer and section link follows. Also: the About Us and FAQ pages, a public order lookup for
-- /track-order/, and free delivery on every order (as the Shipping Policy says).

-- ------------------------------------------------------------ page links may contain "_" (/refund_returns/)
alter table public.pages drop constraint if exists pages_slug_check;
alter table public.pages add constraint pages_slug_check check (slug ~ '^[a-z0-9]+([-_][a-z0-9]+)*$');

-- ------------------------------------------------------------ the old site's addresses
create temporary table old_site_links (kind text, from_slug text, to_slug text) on commit drop;
insert into old_site_links values
  ('page', 'contact', 'contact-us'),
  ('page', 'returns-policy', 'refund_returns'),
  ('page', 'privacy-policy', 'privacy-policy-2'),
  ('page', 'terms', 'terms-of-use'),
  ('category', 'men', 'mens'),
  ('category', 'women', 'womens'),
  ('product', 'saudagar-premium-perfume-gift-set', 'saudagar-premium-perfume-gift-set-5-x-20-ml-100-ml'),
  ('product', '9pm-rebel', 'rebel'),
  ('product', 'oud-al-wahid', 'oud'),
  ('product', 'imagination-wow', 'imagination'),
  ('product', 'fakhir', 'fabhir'),
  ('product', 'erba-pura', 'erba-pura-2'),
  ('product', 'hawas-ice', 'havana-ice'),
  ('product', 'allure', 'alluri'),
  ('product', 'ajmal-blue', 'a-blue'),
  ('product', 'bombshell', 'bomb-shell'),
  ('product', 'ameer-al-oud', 'ameer-al-oud-al-oud'),
  ('product', 'interludee-men', 'intrude-men'),
  ('product', 'arabian-tonka', 'arabian-toka'),
  ('product', 'burmi-oud', 'burmi-oud-2'),
  ('product', 'saudagar-4-piece-perfume-collection', 'saudagar-20ml-x-4-piece-perfume-collection'),
  ('product', 'black-code', 'black-code-perfume'),
  ('product', 'ocean-blue', 'ocean-blue-perfume'),
  ('product', 'white-code', 'white-code-perfume'),
  -- fixed shop places picked in link fields
  ('path', '/shop', '/shop/'),
  ('path', '/gift-pack', '/gift-pack/'),
  ('path', '/notes', '/notes/'),
  ('path', '/story', '/story/'),
  ('path', '/search', '/search/'),
  ('path', '/wishlist', '/wishlist/'),
  ('path', '/account', '/my-account/'),
  ('path', '/checkout', '/checkouts/');

update public.pages p set slug = l.to_slug from old_site_links l where l.kind = 'page' and p.slug = l.from_slug;
update public.categories c set slug = l.to_slug from old_site_links l where l.kind = 'category' and c.slug = l.from_slug;
update public.products p set slug = l.to_slug from old_site_links l where l.kind = 'product' and p.slug = l.from_slug;
update public.order_items i set product_slug = l.to_slug from old_site_links l where l.kind = 'product' and i.product_slug = l.from_slug;

-- Rewrites every saved link ({type, value}) and product source ({mode, category, products}) inside CMS content.
create or replace function app_private.tmp_relink(j jsonb, maps jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare k text; v jsonb; o jsonb; t text;
begin
  if jsonb_typeof(j) = 'array' then
    return (select coalesce(jsonb_agg(app_private.tmp_relink(e, maps) order by n), '[]'::jsonb) from jsonb_array_elements(j) with ordinality x(e, n));
  end if;
  if jsonb_typeof(j) <> 'object' then
    return j;
  end if;
  o := '{}'::jsonb;
  for k, v in select * from jsonb_each(j) loop
    o := o || jsonb_build_object(k, app_private.tmp_relink(v, maps));
  end loop;
  t := o ->> 'type';
  if t is not null and jsonb_typeof(o -> 'value') = 'string' and (maps -> t) ? (o ->> 'value') then
    o := jsonb_set(o, '{value}', maps -> t -> (o ->> 'value'));
  end if;
  if o ? 'mode' then
    if jsonb_typeof(o -> 'category') = 'string' and (maps -> 'category') ? (o ->> 'category') then
      o := jsonb_set(o, '{category}', maps -> 'category' -> (o ->> 'category'));
    end if;
    if jsonb_typeof(o -> 'products') = 'array' then
      o := jsonb_set(o, '{products}', (
        select coalesce(jsonb_agg(coalesce(maps -> 'product' -> (e #>> '{}'), e) order by n), '[]'::jsonb)
        from jsonb_array_elements(o -> 'products') with ordinality x(e, n)));
    end if;
  end if;
  return o;
end $$;

do $$
declare maps jsonb;
begin
  select jsonb_object_agg(kind, m) into maps
  from (select kind, jsonb_object_agg(from_slug, to_slug) m from old_site_links group by kind) x;
  update public.site_blocks set value = app_private.tmp_relink(value, maps) where value is distinct from app_private.tmp_relink(value, maps);
  update public.website_sections set config = app_private.tmp_relink(config, maps) where config is distinct from app_private.tmp_relink(config, maps);
end $$;

drop function app_private.tmp_relink(jsonb, jsonb);

-- ------------------------------------------------------------ free delivery on every order (0 = every order ships free)
update public.settings set value = '0'::jsonb where key = 'shipping.free_threshold';

-- ------------------------------------------------------------ About Us and FAQ (/about-us/, /faq/)
insert into public.pages (slug, title, layout, body, seo_description, position)
select 'about-us', 'About Us', 'rich_text',
  '<p>Saudagar Perfumers is a perfume house in Anakapalle, Andhra Pradesh. We make long-lasting perfumes in 30, 50 and 100 ml: perfumes inspired by the world’s best-known fragrances, traditional Indian florals, and Saudagar originals like Ocean Blue, White Code and Black Code. Today the range has more than 100 perfumes, sets and combos.</p>'
  || '<h2>What we make</h2><ul>'
  || '<li><strong>Inspired perfumes:</strong> our own takes on famous fragrances such as Sauvage, Aventus, Baccarat Rouge 540, Khamrah and Oud Wood. Each product page names the perfume it is inspired by and lists its top, heart and base notes.</li>'
  || '<li><strong>Floral perfumes:</strong> traditional Indian flowers in perfume form: forest jasmine, javadhu, kewda, paarijatham, champa, rose and rajanigandha.</li>'
  || '<li><strong>Saudagar signatures:</strong> Ocean Blue, White Code and Black Code.</li>'
  || '<li><strong>Gift sets and combos:</strong> boxed sets of Saudagar perfumes, including the Premium Perfume Gift Set of five 20 ml bottles.</li></ul>'
  || '<h2>Why shop with us</h2><ul>'
  || '<li>A free 5 ml sample for every 50 ml of perfume in your order, in the scents you choose.</li>'
  || '<li>Free delivery across India. Orders are packed within 1–2 business days and arrive within 2–7 business days after dispatch.</li>'
  || '<li>Cash on delivery: you pay when your parcel arrives.</li></ul>'
  || '<h2>Visit or contact us</h2>'
  || '<p>Anakapalle Bypass, opposite Union Bank, Woodpeta, Anakapalle, Andhra Pradesh 531001</p>'
  || '<p>Email: <a href="mailto:saudagarperfumers@gmail.com">saudagarperfumers@gmail.com</a><br>Phone and WhatsApp: <a href="tel:+918448441388">+91 84484 41388</a></p>',
  'Saudagar Perfumers, Anakapalle: inspired perfumes, Indian floral perfumes and Saudagar signatures in 30, 50 and 100 ml, with free samples and free delivery across India.',
  (select coalesce(max(position), 0) + 1 from public.pages)
where not exists (select 1 from public.pages where slug = 'about-us');

insert into public.pages (slug, title, layout, seo_description, position)
select 'faq', 'Frequently Asked Questions', 'sections',
  'Delivery, payment, free samples, the gift pack, returns and order tracking at Saudagar Perfumers.',
  (select coalesce(max(position), 0) + 1 from public.pages)
where not exists (select 1 from public.pages where slug = 'faq');

insert into public.website_sections (page_id, section_type, label, position, config)
select p.id, 'faq', 'Questions and answers', 0, '{"heading": "", "group": ""}'::jsonb
from public.pages p
where p.slug = 'faq' and not exists (select 1 from public.website_sections s where s.page_id = p.id);

insert into public.faqs (group_name, question, answer, position)
select g, q, a, n from (values
  ('Orders and delivery', 'How long does delivery take?', '<p>We pack orders within 1–2 business days (not on weekends or public holidays). After dispatch, delivery takes 2–7 business days. Remote areas can take a little longer.</p>', 1),
  ('Orders and delivery', 'Is delivery free?', '<p>Yes. Delivery is free on every order within India.</p>', 2),
  ('Orders and delivery', 'How can I pay?', '<p>Cash on delivery: you pay the courier when your parcel arrives.</p>', 3),
  ('Orders and delivery', 'How do I track my order?', '<p>Open <a href="/track-order/">Track Order</a> and enter your order number with the email you ordered with, or sign in to <a href="/my-account/">My account</a>. Once your parcel ships you also get the courier’s tracking number; it can take up to 24 hours to become active.</p>', 4),
  ('Orders and delivery', 'Do I need an account to order?', '<p>Yes. Sign in, or create an account with your email and a password, at checkout. Your orders, addresses and free samples then stay together in My account.</p>', 5),
  ('Orders and delivery', 'Can I cancel my order?', '<p>Yes, from My account, until we pack it. Once an order is packed or shipped it can’t be cancelled.</p>', 6),
  ('Samples and gift packs', 'How do the free samples work?', '<p>For every 50 ml of perfume in your order you get a free 5 ml sample, up to 4 per order. Choose the scents in your bag, or let us surprise you.</p>', 7),
  ('Samples and gift packs', 'What is the gift pack?', '<p>Pick any 5 of our perfumes, each in a 20 ml bottle, packed together in one gift box, with a free 10 ml sample chosen for you. <a href="/gift-pack/">Build your pack</a>.</p>', 8),
  ('Samples and gift packs', 'What sizes do your perfumes come in?', '<p>Our perfumes come in 30, 50 and 100 ml. Gift sets and combos show their own sizes on their pages.</p>', 9),
  ('Samples and gift packs', 'What does “inspired by” mean?', '<p>Our inspired perfumes are Saudagar’s own takes on famous fragrances. Each product page names the perfume it is inspired by and lists its top, heart and base notes.</p>', 10),
  ('Returns', 'Can I return or exchange a perfume?', '<p>Because of hygiene, we can’t take back or exchange perfumes once they are delivered, and we don’t give cash refunds. See our <a href="/refund_returns/">Refund and Returns Policy</a>.</p>', 11),
  ('Returns', 'What if my order arrives damaged, leaking or wrong?', '<p>Contact us within 24 hours of delivery with clear photos or a video. Once we have checked, we replace the product (subject to availability).</p>', 12),
  ('Contact', 'How can I reach you?', '<p>Email <a href="mailto:saudagarperfumers@gmail.com">saudagarperfumers@gmail.com</a>, or call or WhatsApp <a href="tel:+918448441388">+91 84484 41388</a>. Our store is at Anakapalle Bypass, opposite Union Bank, Woodpeta, Anakapalle, Andhra Pradesh 531001.</p>', 13)
) as f(g, q, a, n)
where not exists (select 1 from public.faqs);

-- ------------------------------------------------------------ /track-order/: order number + email, no sign-in
-- Returns the order's progress, courier tracking and item names only (no address or phone), or null when the
-- number and email don't match. Limited to 10 tries per 10 minutes per visitor so numbers can't be guessed.
create or replace function public.track_order(p_order_number text, p_email text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  perform app_private.check_rate_limit('track_order:' || app_private.caller_key(), 10, 600);
  if coalesce(trim(p_order_number), '') = '' or coalesce(trim(p_email), '') = '' then
    return null;
  end if;
  select * into o from public.orders
  where upper(order_number) = upper(trim(p_order_number))
    and lower(coalesce(customer_email, '')) = lower(trim(p_email))
  limit 1;
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'order_number', o.order_number, 'status', o.status,
    'payment_method', o.payment_method, 'payment_status', o.payment_status, 'total', o.total, 'amount_refunded', o.amount_refunded,
    'created_at', o.created_at, 'packed_at', o.packed_at, 'shipped_at', o.shipped_at,
    'out_for_delivery_at', o.out_for_delivery_at, 'delivered_at', o.delivered_at, 'cancelled_at', o.cancelled_at,
    'courier_name', o.courier_name, 'tracking_number', o.tracking_number, 'tracking_url', o.tracking_url,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('name', i.product_name, 'size', i.variant_label, 'qty', i.qty) order by i.position), '[]'::jsonb)
              from public.order_items i where i.order_id = o.id and i.line_type = 'item'));
end $$;
revoke all on function public.track_order(text, text) from public;
grant execute on function public.track_order(text, text) to anon, authenticated;
