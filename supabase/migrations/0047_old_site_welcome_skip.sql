-- 0046 skipped the welcome code by app_metadata.old_site_customer_id, but the account service writes app_metadata in a
-- second statement after the insert that issues the code, so moved accounts still got one. The moving script now also
-- puts old_site_customer_id in user_metadata, which the insert already carries. (A visitor who adds it to their own
-- sign-up only gives up their own welcome code.) app_metadata stays the record the script trusts.
create or replace function app_private.profiles_welcome()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from auth.users u where u.id = new.id
             and (u.raw_app_meta_data ? 'old_site_customer_id' or u.raw_user_meta_data ? 'old_site_customer_id')) then
    return new;
  end if;
  perform app_private.issue_welcome_coupon(new.id);
  return new;
end $$;

-- Remove the welcome codes the 2026-12-09 move issued to moved accounts (none was used).
delete from public.coupons c
using app_private.old_site_ids m
where m.kind = 'customer' and c.assigned_user_id = m.new_id and c.kind = 'welcome'
  and not exists (select 1 from public.coupon_redemptions r where r.coupon_id = c.id);
