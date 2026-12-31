-- Emails: off means off, limits hold, nobody is emailed twice, unsubscribe is respected, only admins and the server get in.
do $$
declare
  p uuid := gen_random_uuid(); v uuid := gen_random_uuid(); o uuid := gen_random_uuid(); c uuid; n int; r public.email_outbox; first_id uuid; t uuid;
begin
  -- Rolled back with the test; the live queue and switch are untouched.
  delete from public.email_outbox; delete from app_private.email_hold;
  update public.email_campaigns set status = 'paused' where status = 'running';
  update public.settings set value = 'false' where key = 'email.enabled';

  -- off: nothing queued, nothing claimed, no campaign, no reset
  perform public.subscribe_newsletter('tst.one@mail-check.dev', 'footer');
  assert (select count(*) from public.email_outbox) = 0, 'off: no welcome email';
  insert into public.email_campaigns (name, audience, ramp, subject) values ('Test', 'subscribers', '{2,3}', 'Test') returning id into c;
  begin perform public.email_start_campaign(c); raise exception 'TEST_FAIL: started while off';
  exception when others then if sqlerrm not like 'EMAIL_OFF%' then raise; end if; end;
  begin perform public.email_log_direct('password_reset', 'x@mail-check.dev'); raise exception 'TEST_FAIL: reset while off';
  exception when others then if sqlerrm not like 'EMAIL_OFF%' then raise; end if; end;
  update public.settings set value = '["tester@mail-check.dev"]' where key = 'email.test_addresses';
  assert public.email_log_direct('password_reset', 'Tester@mail-check.dev') is not null, 'off: a listed test address still gets its reset';
  delete from public.email_outbox;
  insert into public.email_outbox (kind, to_email) values ('welcome', 'tst.one@mail-check.dev');
  assert (select count(*) from public.email_claim(5)) = 0, 'off: a queued email stays';
  delete from public.email_outbox;

  -- on: one welcome per address, however often they press Subscribe
  update public.settings set value = 'true' where key = 'email.enabled';
  perform public.subscribe_newsletter('Tst.One@mail-check.dev', 'footer');
  perform public.subscribe_newsletter('tst.one@mail-check.dev', 'footer');
  assert (select count(*) from public.email_outbox where kind = 'welcome') = 1, 'one welcome';
  select * into r from public.email_claim(5);
  assert r.to_email = 'tst.one@mail-check.dev' and r.status = 'sending', 'claimed';
  assert (select count(*) from public.email_claim(5)) = 0, 'never handed out twice';
  perform public.email_finish(r.id, 'retry', 'temporary');
  assert (select status = 'queued' and send_after > now() from public.email_outbox where id = r.id), 'temporary error waits';
  update public.email_outbox set send_after = now(), attempts = 2 where id = r.id;
  perform public.email_claim(5); perform public.email_finish(r.id, 'retry', 'temporary');
  assert (select status from public.email_outbox where id = r.id) = 'failed', 'three tries, then failed';

  -- the mailbox itself refuses: everything waits
  insert into public.email_outbox (kind, to_email) values ('welcome', 'tst.two@mail-check.dev') returning id into first_id;
  perform public.email_claim(5); perform public.email_finish(first_id, 'hold', 'bad password', 30);
  assert (select status = 'queued' and attempts = 0 from public.email_outbox where id = first_id), 'hold keeps the email';
  assert (select count(*) from public.email_claim(5)) = 0, 'hold stops sending';
  delete from app_private.email_hold; delete from public.email_outbox;

  -- the hard limit: orders stop at 480 in 24 hours, and so do password resets
  insert into public.email_outbox (kind, to_email, status, attempted_at) select 'test', 'fill@mail-check.dev', 'sent', now() from generate_series(1, 478);
  insert into public.email_outbox (kind, to_email) select 'welcome', 'w' || g || '@mail-check.dev' from generate_series(1, 5) g;
  assert (select count(*) from public.email_claim(5)) = 2, 'only up to 480';
  begin perform public.email_log_direct('password_reset', 'x@mail-check.dev'); raise exception 'TEST_FAIL: over the limit';
  exception when others then if sqlerrm not like 'EMAIL_LIMIT%' then raise; end if; end;
  delete from public.email_outbox;

  -- campaign: unsubscribed people left out, test addresses left out, daily step and 400 cap respected
  delete from public.newsletter_signups;
  insert into public.newsletter_signups (email) select 's' || g || '@mail-check.dev' from generate_series(1, 6) g;
  insert into public.newsletter_signups (email) values ('someone@example.com');
  insert into public.email_contacts (email, unsubscribed_at) values ('s1@mail-check.dev', now());
  assert public.email_start_campaign(c) = 5, 'five people';
  begin perform public.email_start_campaign(c); raise exception 'TEST_FAIL: started twice';
  exception when others then if sqlerrm not like 'CAMPAIGN_STARTED%' then raise; end if; end;
  select count(*) into n from public.email_claim(5);
  if (now() at time zone 'Asia/Kolkata')::time between '10:01' and '20:00' then
    assert n between 1 and 2, 'day 1 sends at most 2, got ' || n;
  elsif (now() at time zone 'Asia/Kolkata')::time not between '10:00' and '20:00' then
    assert n = 0, 'nothing at night, got ' || n;
  end if;
  insert into public.email_outbox (kind, to_email, status, attempted_at) select 'test', 'fill@mail-check.dev', 'sent', now() from generate_series(1, 400);
  update public.email_campaigns set ramp = '{400}' where id = c;
  assert (select count(*) from public.email_claim(5)) = 0, 'campaigns stop at 400 in 24 hours';
  delete from public.email_outbox where kind = 'test';

  -- unsubscribing removes the address everywhere and skips what is still queued
  insert into public.email_contacts (email) values ('s6@mail-check.dev') on conflict do nothing;
  select token into t from public.email_contacts where email = 's6@mail-check.dev';
  assert public.email_unsubscribe(t) and not public.email_unsubscribe(gen_random_uuid()), 'only a real code works';
  assert not exists (select 1 from public.newsletter_signups where email = 's6@mail-check.dev'), 'off the list';
  update public.email_outbox set status = 'queued' where to_email = 's6@mail-check.dev';
  perform public.email_claim(5);
  assert (select status from public.email_outbox where to_email = 's6@mail-check.dev') = 'skipped', 'not emailed after unsubscribing';
  perform public.subscribe_newsletter('s6@mail-check.dev', 'footer');
  assert (select unsubscribed_at is null from public.email_contacts where email = 's6@mail-check.dev'), 'signing up again works';

  -- five failures in a row pause the campaign
  update public.email_campaigns set status = 'running' where id = c;
  delete from public.email_outbox;
  insert into public.email_outbox (kind, to_email, campaign_id, status, attempted_at) select 'campaign', 'f' || g || '@mail-check.dev', c, 'failed', now() - interval '1 minute' from generate_series(1, 4) g;
  insert into public.email_outbox (kind, to_email, campaign_id, status, attempted_at) values ('campaign', 'f5@mail-check.dev', c, 'sending', now()) returning id into first_id;
  perform public.email_finish(first_id, 'failed', 'no such address');
  assert (select status from public.email_campaigns where id = c) = 'paused', 'paused after five failures';
  delete from public.email_outbox;

  -- order emails: the trigger itself, on a copied order
  insert into public.orders (id, order_number, client_ref, status, payment_method, payment_status, subtotal, total, customer_name, customer_email, customer_phone, shipping_address, ship_pincode, ship_state, ship_city)
  values (o, 'TST-52', gen_random_uuid(), 'PENDING', 'COD', 'PENDING', 100, 100, 'Asha', 'tst.buyer@mail-check.dev', '9876543210', '{"pincode":"522001"}', '522001', 'Andhra Pradesh', 'Guntur');
  assert (select string_agg(kind, ',') from public.email_outbox where order_id = o) = 'order_placed', 'order received';
  perform set_config('app.order_write', 'on', true);
  update public.orders set status = 'PACKED' where id = o;
  perform set_config('app.importing', 'on', true);
  update public.orders set status = 'SHIPPED' where id = o;
  assert (select count(*) from public.email_outbox where order_id = o) = 1, 'nothing for packed, nothing while importing old orders';
  perform set_config('app.importing', 'off', true);
  update public.orders set status = 'DELIVERED' where id = o;
  update public.orders set admin_note = 'x' where id = o;
  assert (select count(*) from public.email_outbox where order_id = o and kind = 'order_delivered') = 1, 'delivered, once';
end $$;

-- who gets in
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$ declare f text; begin
  foreach f in array array['select 1 from public.email_outbox', 'select 1 from public.email_contacts', 'select 1 from public.email_campaigns',
    'select public.email_overview()', 'select public.email_claim(1)', 'select public.email_start_campaign(gen_random_uuid())'] loop
    begin execute f; raise exception 'TEST_FAIL: visitor ran %', f; exception when insufficient_privilege then null; end;
  end loop;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated","sub":"00000000-0000-0000-0000-000000000052"}', true);
do $$ begin
  assert (select count(*) from public.email_templates) = 0 and (select count(*) from public.email_campaigns) = 0, 'a customer sees nothing';
  begin perform public.email_claim(1); raise exception 'TEST_FAIL: customer claimed'; exception when insufficient_privilege then null; end;
  begin update public.email_campaigns set status = 'running'; raise exception 'TEST_FAIL: status written directly'; exception when insufficient_privilege then null; end;
  begin perform public.email_pause_campaign(gen_random_uuid(), false); raise exception 'TEST_FAIL: customer resumed';
  exception when others then if sqlerrm not like 'NOT_ADMIN%' then raise; end if; end;
end $$;
reset role;
