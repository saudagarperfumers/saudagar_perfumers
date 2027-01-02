-- 0060_date_ranges: the dashboard takes a custom date range, and the customer list can be filtered.

create or replace function app_private.sales_since(p_from timestamptz, p_until timestamptz)
returns setof public.orders language sql stable security definer set search_path = '' as $$
  select * from app_private.sales_since(p_from) s where s.created_at < p_until
$$;
revoke all on function app_private.sales_since(timestamptz, timestamptz) from public, anon, authenticated;

drop function if exists public.admin_dashboard(int);
create or replace function public.admin_dashboard(p_days int default 30, p_from date default null, p_to date default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  -- A custom range (p_from and p_to, both days included) wins over "the last p_days days". At most five years.
  today_ist date := (now() at time zone 'Asia/Kolkata')::date;
  last_day date := least(today_ist, coalesce(greatest(p_from, p_to), today_ist));
  first_day date := greatest(last_day - 1826, least(last_day, coalesce(least(p_from, p_to), last_day - (least(366, greatest(1, coalesce(p_days, 30))) - 1))));
  days int := last_day - first_day + 1;
  since timestamptz := first_day::timestamp at time zone 'Asia/Kolkata';
  until timestamptz := (last_day + 1)::timestamp at time zone 'Asia/Kolkata';
  low int := app_private.setting_num('inventory.low_stock_threshold', 5)::int;
  warnings jsonb := '[]'::jsonb;
  setup jsonb;
  brand jsonb := coalesce((select value from public.site_blocks where key = 'brand'), '{}'::jsonb);
  due_n int;
  due_amt numeric;
  stuck int;
begin
  if not public.is_admin() then
    raise exception 'NOT_ADMIN: Only admins can see this.';
  end if;

  if not app_private.setting_bool('cod.enabled', false) and not app_private.setting_bool('payments.online_enabled', false) then
    warnings := warnings || jsonb_build_object('level', 'critical', 'text', 'Checkout is paused: cash on delivery and online payment are both off.', 'link', '/admin/settings');
  end if;
  select count(*), coalesce(sum(due), 0) into due_n, due_amt from public.refunds_due();
  if due_n > 0 then
    warnings := warnings || jsonb_build_object('level', 'critical',
      'text', due_n || case when due_n = 1 then ' cancelled or returned online order still needs a refund (' else ' cancelled or returned online orders still need refunds (' end
              || app_private.rupees(due_amt) || ').', 'link', '/admin/refunds');
  end if;
  select count(*) into stuck from public.refunds where status = 'PROCESSING' and method = 'RAZORPAY' and created_at < now() - interval '7 days';
  if stuck > 0 then
    warnings := warnings || jsonb_build_object('level', 'serious', 'text', stuck || ' online refund(s) have been processing for over a week. Check their status.', 'link', '/admin/refunds');
  end if;
  if exists (select 1 from public.orders where status = 'PACKED' and shipping_error is not null) then
    warnings := warnings || jsonb_build_object('level', 'serious', 'text', 'A courier booking failed. Open the order and retry.', 'link', '/admin/orders?status=PACKED');
  end if;
  if app_private.setting_bool('samples.enabled', false) and not exists (
    select 1 from public.product_variants v join public.products p on p.id = v.product_id
    where v.kind = 'sample' and v.in_sample_pool and v.is_active and not v.is_hidden and v.stock > 0 and p.is_active and p.archived_at is null) then
    warnings := warnings || jsonb_build_object('level', 'warning', 'text', 'The free sample list is empty, so orders go out without samples.', 'link', '/admin/samples');
  end if;
  if coalesce(app_private.setting('business.gstin') #>> '{}', '') = '' then
    warnings := warnings || jsonb_build_object('level', 'warning', 'text', 'Add your GSTIN and business address before printing invoices.', 'link', '/admin/settings');
  end if;

  -- What's left before launch; each item links to the page that finishes it.
  setup := jsonb_build_array(
    jsonb_build_object('key', 'business', 'label', 'Business details for invoices', 'hint', 'Legal name, GSTIN, registered address and state.',
      'link', '/admin/settings',
      'done', coalesce(app_private.setting('business.legal_name') #>> '{}', '') <> '' and coalesce(app_private.setting('business.gstin') #>> '{}', '') <> ''
              and coalesce(app_private.setting('business.address') #>> '{}', '') <> ''),
    jsonb_build_object('key', 'contact', 'label', 'Real support phone and email', 'hint', 'Shown in the footer, on the contact page and on invoices.',
      'link', '/admin/site',
      'done', coalesce(brand ->> 'support_email', '') ~* '^[^@\s]+@[^@\s]+\.[a-z]{2,}$' and coalesce(brand ->> 'support_email', '') !~* '\.example$'
              and coalesce(brand ->> 'support_phone', '') <> ''),
    jsonb_build_object('key', 'products', 'label', 'Your own products', 'hint', 'Replace or archive the sample products that came with the store.',
      'link', '/admin/products',
      'done', not exists (select 1 from public.products where archived_at is null and is_active and admin_note ilike 'SAMPLE PRODUCT%')),
    jsonb_build_object('key', 'policies', 'label', 'Shipping, returns, privacy and terms pages', 'hint', 'They still contain placeholder text.',
      'link', '/admin/pages',
      'done', not exists (select 1 from public.pages where is_published and body::text ilike '%Placeholder —%')),
    jsonb_build_object('key', 'delivery', 'label', 'Delivery fee and couriers checked', 'hint', 'Fee, free-delivery threshold, couriers and blocked pincodes.',
      'link', '/admin/shipping',
      'done', exists (select 1 from public.settings where (key like 'shipping.%' or key like 'cod.%') and updated_by is not null)),
    jsonb_build_object('key', 'sample_coupon', 'label', 'Example coupon removed', 'hint', 'SAMPLE10 came with the store. Edit or delete it.',
      'link', '/admin/coupons',
      'done', not exists (select 1 from public.coupons where admin_note ilike 'SAMPLE coupon%')),
    jsonb_build_object('key', 'samples', 'label', 'Free sample list filled', 'hint', 'The 5 ml vials customers can choose from.',
      'link', '/admin/samples',
      'done', not app_private.setting_bool('samples.enabled', false) or exists (
        select 1 from public.product_variants v join public.products p on p.id = v.product_id
        where v.kind = 'sample' and v.in_sample_pool and v.is_active and not v.is_hidden and v.stock > 0 and p.is_active and p.archived_at is null))
  );

  return jsonb_build_object(
    'days', days, 'from', first_day, 'to', last_day,
    'kpis', (
      select jsonb_build_object(
        'revenue', coalesce(sum(total), 0),
        'orders', count(*),
        'aov', case when count(*) > 0 then round(sum(total) / count(*)) else 0 end
      )
      from public.orders where created_at >= since and created_at < until and status <> 'CANCELLED' and replacement_for is null
        and (payment_method = 'COD' or payment_status not in ('PENDING', 'FAILED'))
    ) || jsonb_build_object(
      'pending', (select count(*) from public.orders where status = 'PENDING' and (payment_method = 'COD' or payment_status = 'PAID')),
      'unpaid', (select count(*) from public.orders where status = 'PENDING' and payment_method = 'ONLINE' and payment_status in ('PENDING', 'FAILED')),
      'to_ship', (select count(*) from public.orders where status = 'PACKED'),
      'customers', (select count(*) from public.profiles p where not exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = 'admin')),
      'new_customers', (select count(*) from public.profiles p where p.created_at >= since and p.created_at < until and not exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = 'admin')),
      'low_stock', (select count(*) from public.product_variants v join public.products p on p.id = v.product_id
                    where v.is_active and not v.is_hidden and p.archived_at is null and v.stock <= low),
      'returns_waiting', (select count(*) from public.returns where status = 'REQUESTED'),
      'reviews_waiting', (select count(*) from public.reviews where status = 'PENDING'),
      'refunds_due', due_n
    ),
    'series', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'revenue', coalesce(x.revenue, 0), 'orders', coalesce(x.orders, 0)) order by d), '[]'::jsonb)
      from generate_series(first_day, last_day, interval '1 day') d
      left join (
        select (created_at at time zone 'Asia/Kolkata')::date as day, sum(total) as revenue, count(*) as orders
        from public.orders where created_at >= since and created_at < until and status <> 'CANCELLED' and replacement_for is null
          and (payment_method = 'COD' or payment_status not in ('PENDING', 'FAILED')) group by 1
      ) x on x.day = d::date
    ),
    'cities', (
      select coalesce(jsonb_agg(jsonb_build_object('label', ship_city, 'orders', n, 'revenue', rev) order by rev desc), '[]'::jsonb)
      from (select initcap(trim(ship_city)) as ship_city, count(*) n, sum(total) rev from public.orders
            where created_at >= since and created_at < until and status <> 'CANCELLED' and replacement_for is null and ship_city is not null
              and (payment_method = 'COD' or payment_status not in ('PENDING', 'FAILED')) group by 1 order by 3 desc limit 10) c
    ),
    'states', (
      select coalesce(jsonb_agg(jsonb_build_object('label', ship_state, 'orders', n, 'revenue', rev) order by rev desc), '[]'::jsonb)
      from (select ship_state, count(*) n, sum(total) rev from public.orders
            where created_at >= since and created_at < until and status <> 'CANCELLED' and replacement_for is null
              and (payment_method = 'COD' or payment_status not in ('PENDING', 'FAILED')) group by 1 order by 3 desc limit 8) s
    ),
    'products', (
      select coalesce(jsonb_agg(jsonb_build_object('label', name, 'units', units, 'revenue', rev, 'id', product_id) order by rev desc), '[]'::jsonb)
      from (select i.product_id, max(i.product_name) as name, sum(i.qty) units, sum(i.line_total) rev
            from public.order_items i join public.orders o on o.id = i.order_id
            where o.created_at >= since and o.created_at < until and o.status <> 'CANCELLED' and i.line_type = 'item'
              and (o.payment_method = 'COD' or o.payment_status not in ('PENDING', 'FAILED')) group by 1 order by 4 desc limit 10) p
    ),
    'notes', (
      select coalesce(jsonb_agg(jsonb_build_object('label', name, 'revenue', rev) order by rev desc), '[]'::jsonb)
      from (select n.name, sum(i.line_total) rev
            from public.order_items i join public.orders o on o.id = i.order_id
            join public.product_notes pn on pn.product_id = i.product_id join public.notes n on n.id = pn.note_id
            where o.created_at >= since and o.created_at < until and o.status <> 'CANCELLED' and i.line_type = 'item'
              and (o.payment_method = 'COD' or o.payment_status not in ('PENDING', 'FAILED')) group by 1 order by 2 desc limit 10) t
    ),
    'warnings', warnings,
    'setup', setup
  );
end $$;

drop function if exists public.admin_insights(int);
create or replace function public.admin_insights(p_days int default 30, p_from date default null, p_to date default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  today timestamptz := date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';
  -- A custom range (p_from and p_to, both days included) wins over "the last p_days days". At most five years.
  today_ist date := (now() at time zone 'Asia/Kolkata')::date;
  last_day date := least(today_ist, coalesce(greatest(p_from, p_to), today_ist));
  first_day date := greatest(last_day - 1826, least(last_day, coalesce(least(p_from, p_to), last_day - (least(366, greatest(1, coalesce(p_days, 30))) - 1))));
  days int := last_day - first_day + 1;
  since timestamptz := first_day::timestamp at time zone 'Asia/Kolkata';
  until timestamptz := (last_day + 1)::timestamp at time zone 'Asia/Kolkata';
  low int := app_private.setting_num('inventory.low_stock_threshold', 5)::int;
  low_ml numeric := app_private.setting_num('inventory.low_stock_ml', 100);
  revenue numeric;
begin
  if not public.is_admin() then raise exception 'NOT_ADMIN: Only admins can see this.'; end if;

  select coalesce(sum(total), 0) into revenue from app_private.sales_since(since, until);

  return jsonb_build_object(
    'days', days, 'from', first_day, 'to', last_day,
    'today', jsonb_build_object(
      'orders', (select count(*) from app_private.sales_since(today)),
      'revenue', (select coalesce(sum(total), 0) from app_private.sales_since(today)),
      'week_orders', (select count(*) from app_private.sales_since(today - interval '6 days')),
      'week_revenue', (select coalesce(sum(total), 0) from app_private.sales_since(today - interval '6 days')),
      'to_pack', (select count(*) from public.orders where status = 'PENDING' and (payment_method = 'COD' or payment_status = 'PAID')),
      'to_ship', (select count(*) from public.orders where status = 'PACKED'),
      'unpaid', (select count(*) from public.orders where status = 'PENDING' and payment_method = 'ONLINE' and payment_status in ('PENDING', 'FAILED')),
      'returns_waiting', (select count(*) from public.returns where status in ('REQUESTED', 'RECEIVED')),
      'refunds_due', (select count(*) from public.refunds_due())
    ),
    'pipeline', jsonb_build_object(
      'steps', jsonb_build_array(
        jsonb_build_object('status', 'PENDING', 'label', 'To pack', 'count', (select count(*) from public.orders where status = 'PENDING' and (payment_method = 'COD' or payment_status = 'PAID'))),
        jsonb_build_object('status', 'PACKED', 'label', 'Packed', 'count', (select count(*) from public.orders where status = 'PACKED')),
        jsonb_build_object('status', 'SHIPPED', 'label', 'Shipped', 'count', (select count(*) from public.orders where status = 'SHIPPED')),
        jsonb_build_object('status', 'OUT_FOR_DELIVERY', 'label', 'Out for delivery', 'count', (select count(*) from public.orders where status = 'OUT_FOR_DELIVERY')),
        jsonb_build_object('status', 'DELIVERED', 'label', 'Delivered', 'count', (select count(*) from public.orders where status = 'DELIVERED' and delivered_at >= since and delivered_at < until))
      ),
      'cancelled', (select count(*) from public.orders where status = 'CANCELLED' and cancelled_at >= since and cancelled_at < until),
      'rto', (select count(*) from public.orders where status = 'RTO' and rto_at >= since and rto_at < until),
      'late', (
        select coalesce(jsonb_agg(x order by (x ->> 'age')::int desc), '[]'::jsonb) from (
          select jsonb_build_object('id', id, 'order_number', order_number, 'customer', customer_name, 'stage', 'Not packed',
                   'age', floor(extract(epoch from now() - created_at) / 86400)::int) as x
          from public.orders where status = 'PENDING' and (payment_method = 'COD' or payment_status = 'PAID') and created_at < now() - interval '2 days'
          union all
          select jsonb_build_object('id', id, 'order_number', order_number, 'customer', customer_name, 'stage', 'Packed, not shipped',
                   'age', floor(extract(epoch from now() - coalesce(packed_at, created_at)) / 86400)::int)
          from public.orders where status = 'PACKED' and coalesce(packed_at, created_at) < now() - interval '2 days'
          union all
          select jsonb_build_object('id', id, 'order_number', order_number, 'customer', customer_name, 'stage', 'Not delivered yet',
                   'age', floor(extract(epoch from now() - coalesce(shipped_at, created_at)) / 86400)::int)
          from public.orders where status in ('SHIPPED', 'OUT_FOR_DELIVERY') and coalesce(shipped_at, created_at) < now() - interval '10 days'
          limit 25
        ) l
      )
    ),
    'payments', jsonb_build_object(
      'revenue', revenue,
      'cod', (select jsonb_build_object('orders', count(*), 'revenue', coalesce(sum(total), 0)) from app_private.sales_since(since, until) where payment_method = 'COD'),
      'online', (select jsonb_build_object('orders', count(*), 'revenue', coalesce(sum(total), 0)) from app_private.sales_since(since, until) where payment_method = 'ONLINE'),
      'cod_to_collect', (select jsonb_build_object('orders', count(*), 'amount', coalesce(sum(total), 0)) from public.orders
                         where payment_method = 'COD' and payment_status <> 'PAID' and status in ('PENDING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY')),
      'refunds', (select jsonb_build_object('count', count(*), 'amount', coalesce(sum(amount), 0)) from public.refunds where created_at >= since and created_at < until and status <> 'FAILED'),
      'rto_cod', (select count(*) from public.orders where status = 'RTO' and payment_method = 'COD' and rto_at >= since and rto_at < until),
      'cod_shipped', (select count(*) from public.orders where payment_method = 'COD' and shipped_at >= since and shipped_at < until)
    ),
    'stock', jsonb_build_object(
      'low_threshold', low,
      'sold_out', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select jsonb_build_object('id', p.id, 'product', p.name, 'size', v.label, 'sku', v.sku, 'stock', v.stock) as x
        from public.product_variants v join public.products p on p.id = v.product_id
        where v.kind = 'retail' and v.is_active and not v.is_hidden and p.is_active and p.archived_at is null and v.stock <= 0
        order by p.name limit 20) s),
      'low', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select x from (
          select jsonb_build_object('id', p.id, 'product', p.name, 'size', 'liquid', 'sku', null, 'stock', null, 'ml', p.stock_ml) as x, p.stock_ml as k, p.name as n
          from public.products p
          where p.stock_unit = 'ml' and p.is_active and p.archived_at is null and p.stock_ml > 0 and p.stock_ml <= low_ml
          union all
          select jsonb_build_object('id', p.id, 'product', p.name, 'size', v.label, 'sku', v.sku, 'stock', v.stock, 'ml', null), v.stock, p.name
          from public.product_variants v join public.products p on p.id = v.product_id
          where p.stock_unit = 'piece' and v.kind = 'retail' and v.is_active and not v.is_hidden and p.is_active and p.archived_at is null and v.stock > 0 and v.stock <= low
        ) u order by k, n limit 20) s),
      'low_ml', low_ml,
      'best', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select jsonb_build_object('id', i.product_id, 'product', max(i.product_name), 'units', sum(i.qty), 'revenue', sum(i.line_total)) as x
        from public.order_items i join app_private.sales_since(since, until) o on o.id = i.order_id
        where i.line_type = 'item' group by i.product_id order by sum(i.qty) desc limit 5) s),
      'slow', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select jsonb_build_object('id', p.id, 'product', p.name, 'stock', p.total_stock) as x
        from public.products p
        where p.is_active and p.archived_at is null and p.created_at < since
          and not exists (select 1 from public.order_items i join app_private.sales_since(since, until) o on o.id = i.order_id
                          where i.product_id = p.id and i.line_type = 'item')
        order by p.total_stock desc nulls last limit 8) s),
      'never_sold_sizes', (select count(*) from public.product_variants v join public.products p on p.id = v.product_id
                           where v.kind = 'retail' and v.is_active and p.is_active and p.archived_at is null and v.units_sold = 0),
      'vials', (select jsonb_build_object('in_stock', coalesce(sum(v.stock), 0), 'kinds', count(*), 'low', count(*) filter (where v.stock <= low))
                from public.product_variants v join public.products p on p.id = v.product_id
                where v.kind = 'sample' and v.in_sample_pool and v.is_active and p.archived_at is null)
    )
  );
end $$;

drop function if exists public.admin_customers(text, int, int);
create or replace function public.admin_customers(p_search text default null, p_page int default 0, p_page_size int default 50, p_filter text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare term text := nullif(trim(coalesce(p_search, '')), ''); size int := least(200, greatest(1, p_page_size));
begin
  if not public.is_admin() then
    raise exception 'NOT_ADMIN: Only admins can see customers.';
  end if;
  return (
    with everyone as (
      select p.id, p.full_name, p.email, p.phone, p.date_of_birth, p.created_at, p.marketing_opt_in,
        (select count(*) from public.orders o where o.user_id = p.id and o.status <> 'CANCELLED') as orders,
        (select coalesce(sum(total), 0) from public.orders o where o.user_id = p.id and o.status <> 'CANCELLED') as spent,
        (select max(created_at) from public.orders o where o.user_id = p.id) as last_order_at
      from public.profiles p
      where not exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = 'admin')
        and (term is null or p.full_name ilike '%' || term || '%' or p.email ilike '%' || term || '%' or p.phone ilike '%' || term || '%')
    ),
    base as (
      select * from everyone e
      where case p_filter
        when 'ordered' then e.orders > 0
        when 'repeat' then e.orders > 1
        when 'none' then e.orders = 0
        when 'birthday' then e.date_of_birth is not null
        when 'offers' then e.marketing_opt_in
        else true end
    )
    select jsonb_build_object(
      'count', (select count(*) from base),
      'rows', coalesce((select jsonb_agg(to_jsonb(b) order by b.created_at desc) from (select * from base order by created_at desc offset greatest(0, p_page) * size limit size) b), '[]'::jsonb))
  );
end $$;

revoke all on function public.admin_dashboard(int, date, date) from public, anon;
revoke all on function public.admin_insights(int, date, date) from public, anon;
revoke all on function public.admin_customers(text, int, int, text) from public, anon;
grant execute on function public.admin_dashboard(int, date, date) to authenticated;
grant execute on function public.admin_insights(int, date, date) to authenticated;
grant execute on function public.admin_customers(text, int, int, text) to authenticated;
