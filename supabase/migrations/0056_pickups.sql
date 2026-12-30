-- 0056_pickups: remember when a courier pickup could not be arranged, and tell the admins once.

alter table public.orders add column if not exists pickup_error text;

create or replace function public.save_pickup(p_order uuid, p_pickup timestamptz, p_error text)
returns void language plpgsql security definer set search_path = '' as $$
declare o record;
begin
  select id, order_number, pickup_error into o from public.orders where id = p_order for update;
  if not found then return; end if;
  perform set_config('app.order_write', 'on', true);
  update public.orders set pickup_scheduled_at = p_pickup, pickup_error = left(p_error, 500) where id = p_order;
  perform set_config('app.order_write', 'off', true);
  -- A failed retry is already on the admin's screen, so only the first failure rings the bell.
  if p_error is not null and o.pickup_error is null then
    perform app_private.notify_admin('shipping', 'Pickup not arranged · ' || o.order_number,
      'The parcel is booked but nobody is coming for it yet. Open the order and press Request pickup again.', '/admin/orders/' || o.id);
  end if;
end $$;
revoke execute on function public.save_pickup(uuid, timestamptz, text) from public, anon, authenticated;
grant execute on function public.save_pickup(uuid, timestamptz, text) to service_role;
