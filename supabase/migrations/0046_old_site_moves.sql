-- Moving data from the old WooCommerce shop, the safe way (scripts/old-site/woo-import.mjs).
-- 1. app_private.old_site_ids: every moved row's old id → new id and the run (batch) that moved it. Re-runs skip
--    what is already here, a run can be undone by its batch, and the admin can't break it by editing notes.
-- 2. The import marks its own transaction with `set local app.importing = 'on'`; the new-order alert and the
--    pincode check skip those rows. Nothing is switched off for other visitors, and nothing stays switched off.
-- 3. Moved accounts carry app_metadata.old_site_customer_id (only the server can write app_metadata) and get no
--    welcome code: they are existing customers.

create table if not exists app_private.old_site_ids (
  kind text not null check (kind in ('customer', 'order')),
  old_id bigint not null,
  new_id uuid not null,
  batch text not null,
  moved_at timestamptz not null default now(),
  primary key (kind, old_id),
  unique (kind, new_id)
);

create or replace function app_private.notify_orders()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if current_setting('app.importing', true) = 'on' then
    return new;
  end if;
  if tg_op = 'INSERT' and new.replacement_for is null then
    perform app_private.notify_admin('order', 'New order ' || new.order_number,
      coalesce(new.customer_name, 'Customer') || ' · ' || app_private.rupees(new.total) || ' · ' ||
      case when new.payment_method = 'COD' then 'cash on delivery' else 'online' end, '/admin/orders/' || new.id);
  elsif tg_op = 'UPDATE' and new.shipping_error is not null and new.shipping_error is distinct from old.shipping_error then
    perform app_private.notify_admin('shipping', 'Courier booking failed · ' || new.order_number, left(new.shipping_error, 200), '/admin/orders/' || new.id);
  elsif tg_op = 'UPDATE' and new.payment_method = 'ONLINE' and new.payment_status = 'PAID' and old.payment_status <> 'PAID' then
    perform app_private.notify_admin('order', 'Paid online · ' || new.order_number, app_private.rupees(new.total), '/admin/orders/' || new.id);
  end if;
  return new;
end $$;

create or replace function app_private.orders_check_pincode()
returns trigger language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  if current_setting('app.importing', true) = 'on' then
    return new;  -- past orders: the address was already delivered to
  end if;
  r := public.check_pincode(new.ship_pincode, exists (
    select 1 from public.order_items i join public.products p on p.id = i.product_id where i.order_id = new.id and p.ships_surface_only));
  if not (r ->> 'serviceable')::boolean then
    raise exception 'PINCODE_UNSERVICEABLE: %', r ->> 'message';
  end if;
  if new.payment_method = 'COD' and not (r ->> 'cod')::boolean then
    raise exception 'COD_UNAVAILABLE: Cash on delivery isn''t available for pincode %. Choose online payment.', new.ship_pincode;
  end if;
  new.courier := coalesce(new.courier, r ->> 'courier');
  return new;
end $$;

create or replace function app_private.profiles_welcome()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from auth.users u where u.id = new.id and u.raw_app_meta_data ? 'old_site_customer_id') then
    return new;
  end if;
  perform app_private.issue_welcome_coupon(new.id);
  return new;
end $$;

-- The first move (2026-12-09) kept the old id in user_metadata, which the customer can edit: move it to app_metadata
-- and record those accounts.
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('old_site_customer_id', raw_user_meta_data -> 'old_site_customer_id'),
    raw_user_meta_data = raw_user_meta_data - 'old_site_customer_id'
where raw_user_meta_data ? 'old_site_customer_id';

insert into app_private.old_site_ids (kind, old_id, new_id, batch, moved_at)
select 'customer', (raw_app_meta_data ->> 'old_site_customer_id')::bigint, id, 'first-move-2026-12-09', created_at
from auth.users where raw_app_meta_data ? 'old_site_customer_id'
on conflict do nothing;
