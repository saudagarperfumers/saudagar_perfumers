-- Bug since 0013: refresh_product_derived/search/rating switched app.derived_write 'off' when done, wiping the caller's
-- 'on' for the rest of its transaction. Placing an order updates the size's sales count first, which fires
-- refresh_product_derived, so the product's own count update right after it was silently reverted: products.units_sold
-- stayed 0 and the "Best selling" sort never worked. The helpers now put the flag back to what they found.

create or replace function app_private.refresh_product_derived(pid uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare prev text := coalesce(current_setting('app.derived_write', true), '');
begin
  perform set_config('app.derived_write', 'on', true);
  update public.products p set
    total_stock = coalesce((
      select sum(v.stock) from public.product_variants v
      where v.product_id = p.id and v.kind = 'retail' and v.is_active and not v.is_hidden), 0),
    available_sizes = coalesce(array(
      select distinct v.size_ml from public.product_variants v
      where v.product_id = p.id and v.kind = 'retail' and v.is_active and not v.is_hidden and v.size_ml is not null
      order by v.size_ml), '{}'),
    min_price = (
      select min(coalesce(v.price, p.base_price)) from public.product_variants v
      where v.product_id = p.id and v.kind = 'retail' and v.is_active and not v.is_hidden),
    max_price = (
      select max(coalesce(v.price, p.base_price)) from public.product_variants v
      where v.product_id = p.id and v.kind = 'retail' and v.is_active and not v.is_hidden)
  where p.id = pid;
  perform set_config('app.derived_write', prev, true);
end $$;

create or replace function app_private.refresh_product_search(pid uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  head text; notes_text text; rest text;
  prev text := coalesce(current_setting('app.derived_write', true), '');
begin
  select concat_ws(' ', p.name, p.badge) into head from public.products p where p.id = pid;
  if head is null then return; end if;
  select string_agg(concat_ws(' ', n.name, fo.label), ' ') into notes_text
    from public.product_notes pn
    join public.notes n on n.id = pn.note_id
    left join public.attribute_options fo on fo.id = n.family_option_id
    where pn.product_id = pid;
  select concat_ws(' ',
      p.short_description, p.concentration_note,
      (select c.name from public.categories c where c.id = p.primary_category_id),
      (select string_agg(c.name, ' ') from public.product_categories pc join public.categories c on c.id = pc.category_id where pc.product_id = pid),
      (select string_agg(c.name, ' ') from public.product_collections pc join public.collections c on c.id = pc.collection_id where pc.product_id = pid),
      (select string_agg(o.label, ' ') from public.product_attributes pa join public.attribute_options o on o.id = pa.option_id where pa.product_id = pid))
    into rest from public.products p where p.id = pid;
  perform set_config('app.derived_write', 'on', true);
  update public.products set
    search_text = lower(concat_ws(' ', head, notes_text, rest)),
    search_vector =
      setweight(to_tsvector('simple', extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(head, ''))), 'A') ||
      setweight(to_tsvector('simple', extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(notes_text, ''))), 'B') ||
      setweight(to_tsvector('simple', extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(rest, ''))), 'C')
  where id = pid;
  perform set_config('app.derived_write', prev, true);
end $$;

create or replace function app_private.refresh_product_rating(pid uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare prev text := coalesce(current_setting('app.derived_write', true), '');
begin
  perform set_config('app.derived_write', 'on', true);
  update public.products p set
    rating_avg = coalesce((select round(avg(rating)::numeric, 2) from public.reviews where product_id = pid and status = 'APPROVED'), 0),
    rating_count = (select count(*) from public.reviews where product_id = pid and status = 'APPROVED')
  where p.id = pid;
  perform set_config('app.derived_write', prev, true);
end $$;

-- Back-fill: each product's sales = its item lines in orders that were not cancelled or returned
-- (the same lines placing an order adds and cancelling takes back; moved returns were never counted).
do $$
begin
  perform set_config('app.derived_write', 'on', true);
  update public.products p set units_sold = coalesce(x.q, 0)
  from public.products p2
  left join (select i.product_id, sum(i.qty)::int q from public.order_items i join public.orders o on o.id = i.order_id
             where i.line_type = 'item' and i.product_id is not null and o.status not in ('CANCELLED', 'RTO') group by 1) x
    on x.product_id = p2.id
  where p.id = p2.id and p.units_sold is distinct from coalesce(x.q, 0);
  perform set_config('app.derived_write', 'off', true);
end $$;
