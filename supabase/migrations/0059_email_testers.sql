-- 0059_email_testers: while sending is off, password resets still reach the addresses listed here, for testing.

insert into public.settings (key, value, is_public, description) values
  ('email.test_addresses', '["carbonisgod17@gmail.com"]', false, 'Password reset emails reach these addresses even while emails are off')
on conflict (key) do nothing;

create or replace function public.email_log_direct(p_kind text, p_email text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  if p_kind not in ('password_reset', 'account', 'test') then raise exception 'EMAIL_KIND: Unknown email.'; end if;
  if p_kind <> 'test' and not app_private.email_on()
     and not coalesce(app_private.setting('email.test_addresses') ? lower(trim(p_email)), false) then
    raise exception 'EMAIL_OFF: Password emails are not switched on yet. Please contact us and we will help you sign in.';
  end if;
  if app_private.email_used() >= 480 then raise exception 'EMAIL_LIMIT: Today''s email limit is reached. Please try again tomorrow.'; end if;
  insert into public.email_outbox (kind, to_email, status, attempts, attempted_at) values (p_kind, lower(trim(p_email)), 'sending', 1, now()) returning id into new_id;
  return new_id;
end $$;
