-- 0052 Emails: password reset, order updates, newsletter welcome and campaigns, sent through the store's mailbox.
-- Nothing is sent, or even queued, while `email.enabled` is false (the default). The daily limits live in email_claim,
-- the only way a queued email leaves the database, so no page, script or retry can go past them.

insert into public.settings (key, value, is_public, description) values
  ('email.enabled', 'false', false, 'Master switch: no email goes to a customer while this is off'),
  ('email.daily_cap', '400', false, 'Campaigns stop when this many emails (of every kind) went out in the last 24 hours. Never above 400.'),
  ('email.site_url', '"https://saudagarperfumers.in"', false, 'Address of the website that links in emails open'),
  ('email.image_copies', '{}', false, 'Product photo address → JPG copy, for mail apps that cannot show WebP')
on conflict (key) do nothing;

alter table public.admin_notifications drop constraint if exists admin_notifications_kind_check;
alter table public.admin_notifications add constraint admin_notifications_kind_check
  check (kind in ('order', 'shipping', 'return', 'low_stock', 'review', 'back_in_stock', 'refund', 'email'));

-- ============================================================ wording of the automatic emails
create table if not exists public.email_templates (
  key text primary key check (key in ('password_reset', 'order_placed', 'order_shipped', 'order_delivered', 'order_cancelled', 'welcome')),
  is_active boolean not null default true,
  subject text not null check (length(trim(subject)) between 1 and 150),
  preheader text not null default '',
  heading text not null default '',
  body text not null default '',
  button_label text not null default '',
  button_path text not null default '/' check (button_path ~ '^/([^/\\]|$)'),
  button2_label text not null default '',
  button2_path text not null default '/' check (button2_path ~ '^/([^/\\]|$)'),
  show_products boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.email_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  audience text not null default 'subscribers' check (audience in ('subscribers', 'buyers', 'everyone')),
  -- Most emails on day 1, day 2, …; the last number repeats until everyone has theirs.
  ramp int[] not null default '{50,100,200,300,350,400}' check (cardinality(ramp) between 1 and 60 and 1 <= all (ramp) and 400 >= all (ramp)),
  status text not null default 'draft' check (status in ('draft', 'running', 'paused', 'done')),
  subject text not null check (length(trim(subject)) between 1 and 150),
  preheader text not null default '',
  heading text not null default '',
  body text not null default '',
  button_label text not null default '',
  button_path text not null default '/' check (button_path ~ '^/([^/\\]|$)'),
  button2_label text not null default '',
  button2_path text not null default '/' check (button2_path ~ '^/([^/\\]|$)'),
  show_products boolean not null default true,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists email_campaigns_one_running on public.email_campaigns ((true)) where status = 'running';

-- ============================================================ queue, log and opt-outs
create table if not exists public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  to_email text not null,
  to_name text,
  order_id uuid references public.orders (id) on delete cascade,
  campaign_id uuid references public.email_campaigns (id) on delete cascade,
  dedupe_key text unique,
  position int not null default 0,
  status text not null default 'queued' check (status in ('queued', 'sending', 'sent', 'failed', 'skipped')),
  attempts int not null default 0,
  error text,
  send_after timestamptz not null default now(),
  attempted_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists email_outbox_queued on public.email_outbox (send_after) where status = 'queued';
create index if not exists email_outbox_attempted on public.email_outbox (attempted_at);
create index if not exists email_outbox_campaign on public.email_outbox (campaign_id, position);
create index if not exists email_outbox_order on public.email_outbox (order_id);

-- One private unsubscribe code per address.
create table if not exists public.email_contacts (
  email text primary key check (email = lower(email)),
  token uuid not null unique default gen_random_uuid(),
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Until when sending waits after the mailbox refused us (wrong password, Gmail's own limit).
create table if not exists app_private.email_hold (one boolean primary key default true check (one), until timestamptz not null, reason text);

alter table public.email_templates enable row level security;
alter table public.email_campaigns enable row level security;
alter table public.email_outbox enable row level security;
alter table public.email_contacts enable row level security;

revoke all on public.email_templates, public.email_campaigns, public.email_outbox, public.email_contacts from anon, authenticated;
grant all on public.email_templates, public.email_campaigns, public.email_outbox, public.email_contacts to service_role;
grant select on public.email_templates, public.email_campaigns, public.email_outbox to authenticated;
grant update (is_active, subject, preheader, heading, body, button_label, button_path, button2_label, button2_path, show_products, updated_at)
  on public.email_templates to authenticated;
-- Status is not writable: a campaign starts, pauses and resumes only through the functions below.
grant insert (name, audience, ramp, subject, preheader, heading, body, button_label, button_path, button2_label, button2_path, show_products),
      update (name, audience, ramp, subject, preheader, heading, body, button_label, button_path, button2_label, button2_path, show_products, updated_at),
      delete on public.email_campaigns to authenticated;

drop policy if exists email_templates_admin on public.email_templates;
create policy email_templates_admin on public.email_templates for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists email_outbox_admin on public.email_outbox;
create policy email_outbox_admin on public.email_outbox for select to authenticated using ((select public.is_admin()));
drop policy if exists email_campaigns_read on public.email_campaigns;
create policy email_campaigns_read on public.email_campaigns for select to authenticated using ((select public.is_admin()));
drop policy if exists email_campaigns_add on public.email_campaigns;
create policy email_campaigns_add on public.email_campaigns for insert to authenticated with check ((select public.is_admin()));
drop policy if exists email_campaigns_edit on public.email_campaigns;
create policy email_campaigns_edit on public.email_campaigns for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
-- A campaign that has sent anything keeps its record.
drop policy if exists email_campaigns_delete on public.email_campaigns;
create policy email_campaigns_delete on public.email_campaigns for delete to authenticated using ((select public.is_admin()) and status = 'draft');

-- ============================================================ queueing
create or replace function app_private.email_on() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(app_private.setting('email.enabled') = 'true'::jsonb, false)
$$;

create or replace function app_private.queue_email(p_kind text, p_email text, p_name text, p_order uuid, p_dedupe text)
returns void language plpgsql security definer set search_path = '' as $$
declare e text := lower(trim(coalesce(p_email, '')));
begin
  if not app_private.email_on() or e !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'
     or not exists (select 1 from public.email_templates where key = p_kind and is_active) then
    return;
  end if;
  insert into public.email_outbox (kind, to_email, to_name, order_id, dedupe_key)
  values (p_kind, e, p_name, p_order, p_dedupe) on conflict (dedupe_key) do nothing;
end $$;

create or replace function app_private.email_orders()
returns trigger language plpgsql security definer set search_path = '' as $$
declare k text;
begin
  if current_setting('app.importing', true) = 'on' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.payment_method = 'COD' and new.replacement_for is null then k := 'order_placed'; end if;
  elsif new.payment_method = 'ONLINE' and new.payment_status = 'PAID' and old.payment_status in ('PENDING', 'FAILED') and new.status <> 'CANCELLED' then
    k := 'order_placed';
  elsif new.status is distinct from old.status then
    k := case new.status
      when 'SHIPPED' then 'order_shipped'
      when 'DELIVERED' then 'order_delivered'
      -- An online order nobody paid for expires silently.
      when 'CANCELLED' then case when new.payment_method = 'COD' or new.paid_at is not null then 'order_cancelled' end
    end;
  end if;
  if k is not null then
    -- An email problem never blocks an order.
    begin
      perform app_private.queue_email(k, new.customer_email, new.customer_name, new.id, 'order:' || new.id || ':' || k);
    exception when others then
      raise warning 'email for order % not queued: %', new.order_number, sqlerrm;
    end;
  end if;
  return new;
end $$;
drop trigger if exists email_orders on public.orders;
create trigger email_orders after insert or update on public.orders for each row execute function app_private.email_orders();

-- Footer "Stay in touch": saves the address, undoes an earlier unsubscribe and says welcome (once per address, and
-- at most 50 a day, so a flood of made-up addresses cannot use up the mailbox).
create or replace function public.subscribe_newsletter(p_email text, p_source text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare e text := lower(trim(coalesce(p_email, '')));
begin
  if e !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or length(e) > 254 then
    raise exception 'EMAIL_INVALID: Enter a valid email address.';
  end if;
  insert into public.newsletter_signups (email, source) values (e, left(p_source, 40))
  on conflict ((lower(email))) do nothing;
  update public.email_contacts set unsubscribed_at = null where email = e and unsubscribed_at is not null;
  if (select count(*) from public.email_outbox where kind = 'welcome' and created_at > now() - interval '24 hours') < 50 then
    perform app_private.queue_email('welcome', e, null, null, 'welcome:' || e);
  end if;
end $$;

-- ============================================================ campaigns
create or replace function app_private.email_audience(p_audience text)
returns table (email text, name text, last_order timestamptz)
language sql stable security definer set search_path = '' as $$
  with people as (
    select lower(trim(o.customer_email)) as email, o.customer_name as name, o.created_at as at
      from public.orders o where p_audience in ('buyers', 'everyone') and o.status <> 'CANCELLED'
    union all
    select lower(trim(p.email)), p.full_name, null from public.profiles p where p_audience = 'everyone'
    union all
    select lower(trim(n.email)), null, null from public.newsletter_signups n where p_audience in ('subscribers', 'everyone')
  )
  select p.email, (array_agg(p.name order by p.at desc nulls last) filter (where trim(coalesce(p.name, '')) <> ''))[1], max(p.at)
  from people p
  where p.email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' and p.email !~ '(@|\.)(example\.(com|org|net)|test|invalid|localhost)$'
    and not exists (select 1 from public.email_contacts c where c.email = p.email and c.unsubscribed_at is not null)
  group by p.email
$$;

-- Server only: the email function first checks the mailbox and that the site address shows this store.
create or replace function public.email_start_campaign(p_campaign uuid)
returns int language plpgsql security definer set search_path = '' as $$
declare c public.email_campaigns; n int;
begin
  if not app_private.email_on() then
    raise exception 'EMAIL_OFF: Switch sending on first.';
  end if;
  select * into c from public.email_campaigns where id = p_campaign for update;
  if not found then raise exception 'CAMPAIGN_NOT_FOUND: That campaign no longer exists.'; end if;
  if c.status <> 'draft' then raise exception 'CAMPAIGN_STARTED: This campaign was already started.'; end if;
  if exists (select 1 from public.email_campaigns where status = 'running') then
    raise exception 'CAMPAIGN_BUSY: Another campaign is still sending. Wait for it to finish or pause it.';
  end if;
  insert into public.email_outbox (kind, to_email, to_name, campaign_id, dedupe_key, position)
  select 'campaign', a.email, a.name, c.id, 'campaign:' || c.id || ':' || a.email, row_number() over (order by a.last_order desc nulls last, a.email)
  from app_private.email_audience(c.audience) a;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'CAMPAIGN_EMPTY: There is nobody in this audience yet.'; end if;
  update public.email_campaigns set status = 'running', started_at = now(), updated_at = now() where id = c.id;
  return n;
end $$;

create or replace function public.email_pause_campaign(p_campaign uuid, p_paused boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'NOT_ADMIN: Only admins can change campaigns.'; end if;
  if not p_paused and exists (select 1 from public.email_campaigns where status = 'running' and id <> p_campaign) then
    raise exception 'CAMPAIGN_BUSY: Another campaign is still sending. Wait for it to finish or pause it.';
  end if;
  update public.email_campaigns set status = case when p_paused then 'paused' else 'running' end, updated_at = now()
  where id = p_campaign and status = case when p_paused then 'running' else 'paused' end;
  if not found then raise exception 'CAMPAIGN_STATE: This campaign changed meanwhile. Refresh the page.'; end if;
end $$;

-- ============================================================ sending
create or replace function app_private.email_used() returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.email_outbox where attempted_at > now() - interval '24 hours'
$$;

/* Hands out the next emails to send and marks them, so two runs never send the same one. Limits:
   - campaigns only while everything sent in 24 h is under the daily cap (400 at most), 10:00–20:00 India time,
     spread evenly over the day and never more than today's step of the ramp;
   - orders and welcomes up to 480, which keeps Gmail's 500 out of reach. */
create or replace function public.email_claim(p_limit int default 5)
returns setof public.email_outbox language plpgsql security definer set search_path = '' as $$
declare
  used int; room int; cap int; c public.email_campaigns; ids uuid[] := '{}'; more uuid[];
  local_now timestamp := now() at time zone 'Asia/Kolkata';
  day_no int; today int; due int;
begin
  if not app_private.email_on() or exists (select 1 from app_private.email_hold where until > now())
     or not pg_try_advisory_xact_lock(hashtext('email_claim')) then
    return;
  end if;
  -- A run that died mid-send: not repeated, so nobody can get the same email twice.
  update public.email_outbox set status = 'failed', error = 'No answer from the mail server. Not sent again, to avoid a duplicate.'
  where status = 'sending' and attempted_at < now() - interval '10 minutes';
  update public.email_outbox set status = 'skipped', error = 'Too old to be useful.'
  where status = 'queued' and campaign_id is null and created_at < now() - interval '2 days';
  update public.email_outbox o set status = 'skipped', error = 'Unsubscribed.'
  where o.status = 'queued' and o.kind in ('campaign', 'welcome')
    and exists (select 1 from public.email_contacts x where x.email = o.to_email and x.unsubscribed_at is not null);

  used := app_private.email_used();
  room := least(greatest(p_limit, 0), 10, 480 - used);
  if room > 0 then
    select coalesce(array_agg(q.id), '{}') into ids from (
      select id from public.email_outbox where status = 'queued' and campaign_id is null and send_after <= now()
      order by created_at limit room) q;
  end if;

  select * into c from public.email_campaigns where status = 'running';
  if c.id is not null then
    if not exists (select 1 from public.email_outbox where campaign_id = c.id and status in ('queued', 'sending')) then
      update public.email_campaigns set status = 'done', finished_at = now(), updated_at = now() where id = c.id;
      perform app_private.notify_admin('email', 'Campaign finished: ' || c.name, null, '/admin/emails');
    elsif local_now::time between '10:00' and '20:00' then
      cap := least(coalesce((app_private.setting('email.daily_cap') #>> '{}')::int, 400), 400);
      select count(distinct (attempted_at at time zone 'Asia/Kolkata')::date) filter (where (attempted_at at time zone 'Asia/Kolkata')::date < local_now::date),
             count(*) filter (where (attempted_at at time zone 'Asia/Kolkata')::date = local_now::date)
        into day_no, today from public.email_outbox where campaign_id = c.id and attempted_at is not null;
      due := ceil(c.ramp[least(day_no + 1, cardinality(c.ramp))] * (extract(epoch from local_now::time - time '10:00') / 36000.0))::int - today;
      room := least(room - cardinality(ids), due, cap - used - cardinality(ids), 3);
      if room > 0 then
        select coalesce(array_agg(q.id), '{}') into more from (
          select id from public.email_outbox where campaign_id = c.id and status = 'queued' and send_after <= now()
          order by position limit room) q;
        ids := ids || more;
      end if;
    end if;
  end if;

  insert into public.email_contacts (email) select distinct to_email from public.email_outbox where id = any (ids) on conflict do nothing;
  return query update public.email_outbox set status = 'sending', attempts = attempts + 1, attempted_at = now(), error = null
    where id = any (ids) returning *;
end $$;

-- p_result: sent | retry (temporary) | failed (this address) | hold (the mailbox itself refuses: wait, then go on)
create or replace function public.email_finish(p_id uuid, p_result text, p_error text default null, p_hold_minutes int default 30)
returns void language plpgsql security definer set search_path = '' as $$
declare o public.email_outbox;
begin
  select * into o from public.email_outbox where id = p_id for update;
  if not found or o.status <> 'sending' then return; end if;
  if p_result = 'sent' then
    update public.email_outbox set status = 'sent', sent_at = now() where id = p_id;
  elsif p_result = 'hold' then
    -- Password emails carry a one-hour link that is never stored, so they cannot be sent again later.
    update public.email_outbox set status = case when kind in ('password_reset', 'account', 'test') then 'failed' else 'queued' end,
      attempts = attempts - 1, error = left(p_error, 300) where id = p_id;
    if not exists (select 1 from app_private.email_hold where until > now()) then
      insert into app_private.email_hold (until, reason) values (now() + make_interval(mins => p_hold_minutes), left(p_error, 300))
      on conflict (one) do update set until = excluded.until, reason = excluded.reason;
      perform app_private.notify_admin('email', 'Emails are waiting: the mailbox refused to send', left(p_error, 200), '/admin/emails');
    end if;
  elsif p_result = 'retry' and o.attempts < 3 and o.kind not in ('password_reset', 'account', 'test') then
    update public.email_outbox set status = 'queued', send_after = now() + interval '10 minutes', error = left(p_error, 300) where id = p_id;
  else
    update public.email_outbox set status = 'failed', error = left(p_error, 300) where id = p_id;
  end if;
  -- Five failures in a row: stop the campaign before the mailbox gets a bad name.
  if o.campaign_id is not null and p_result <> 'sent' and (
    select count(*) = 5 and bool_and(r.status in ('failed', 'queued')) from (
      select status from public.email_outbox where campaign_id = o.campaign_id and attempted_at is not null order by attempted_at desc limit 5) r) then
    update public.email_campaigns set status = 'paused', updated_at = now() where id = o.campaign_id and status = 'running';
    if found then
      perform app_private.notify_admin('email', 'Campaign paused: 5 emails in a row failed', left(p_error, 200), '/admin/emails');
    end if;
  end if;
end $$;

-- An email sent straight away (password reset, test): counted against the same limit. Tests work while sending is off.
create or replace function public.email_log_direct(p_kind text, p_email text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  if p_kind not in ('password_reset', 'account', 'test') then raise exception 'EMAIL_KIND: Unknown email.'; end if;
  if p_kind <> 'test' and not app_private.email_on() then raise exception 'EMAIL_OFF: Emails are not switched on yet.'; end if;
  if app_private.email_used() >= 480 then raise exception 'EMAIL_LIMIT: Today''s email limit is reached. Please try again tomorrow.'; end if;
  insert into public.email_outbox (kind, to_email, status, attempts, attempted_at) values (p_kind, lower(trim(p_email)), 'sending', 1, now()) returning id into new_id;
  return new_id;
end $$;

-- ============================================================ unsubscribe
create or replace function public.email_unsubscribe(p_token uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare e text;
begin
  update public.email_contacts set unsubscribed_at = coalesce(unsubscribed_at, now()) where token = p_token returning email into e;
  if e is null then return false; end if;
  delete from public.newsletter_signups where lower(email) = e;
  update public.profiles set marketing_opt_in = false where lower(email) = e and marketing_opt_in;
  return true;
end $$;

-- ============================================================ the numbers on Admin → Emails
create or replace function public.email_overview()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'NOT_ADMIN: Only admins can see this.'; end if;
  return jsonb_build_object(
    'used', app_private.email_used(),
    'waiting', (select count(*) from public.email_outbox where status = 'queued'),
    'failed', (select count(*) from public.email_outbox where status = 'failed' and created_at > now() - interval '7 days'),
    'unsubscribed', (select count(*) from public.email_contacts where unsubscribed_at is not null),
    'hold', (select jsonb_build_object('until', until, 'reason', reason) from app_private.email_hold where until > now()),
    'audiences', (select jsonb_object_agg(a, (select count(*) from app_private.email_audience(a))) from unnest(array['subscribers', 'buyers', 'everyone']) a),
    'campaigns', coalesce((select jsonb_object_agg(campaign_id, n) from (
      select campaign_id, jsonb_build_object('total', count(*), 'sent', count(*) filter (where status = 'sent'),
        'failed', count(*) filter (where status = 'failed'), 'skipped', count(*) filter (where status = 'skipped')) as n
      from public.email_outbox where campaign_id is not null group by campaign_id) t), '{}'::jsonb));
end $$;

-- ============================================================ who may call what
do $$
declare f text;
begin
  foreach f in array array['email_start_campaign(uuid)', 'email_claim(int)', 'email_finish(uuid,text,text,int)', 'email_log_direct(text,text)',
    'email_pause_campaign(uuid,boolean)', 'email_unsubscribe(uuid)', 'email_overview()'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
grant execute on function public.email_pause_campaign(uuid, boolean), public.email_overview() to authenticated;
grant execute on function public.email_unsubscribe(uuid) to anon, authenticated;

-- ============================================================ every minute, only when switched on and something waits
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('email-queue', '* * * * *', $cron$
      select net.http_post(
        url := (select value #>> '{}' from public.settings where key = 'shipping.functions_url') || '/email',
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook-secret',
          coalesce((select decrypted_secret from vault.decrypted_secrets where name = 'shipping_hook_secret'), '')),
        body := '{"action":"process"}'::jsonb)
      where app_private.email_on() and exists (select 1 from public.email_outbox where status in ('queued', 'sending') and send_after <= now())
    $cron$);
  end if;
end $$;

-- ============================================================ first wording (all of it editable in Admin → Emails)
insert into public.email_templates (key, subject, preheader, heading, body, button_label, button_path, show_products) values
  ('password_reset', 'Set your new password', 'The link works for one hour.', 'Set a new password',
   E'We received a request to set a new password for your Saudagar Perfumers account. Use the button below to choose one.\n\nThe link works once and expires in one hour. If you did not ask for this, you can ignore this email and nothing will change.',
   'Set new password', '/reset-password/', false),
  ('order_placed', 'We have your order', 'Thank you for ordering from Saudagar Perfumers.', 'Thank you for your order',
   E'We have received your order and will start preparing it. We will email you again with the tracking details as soon as it ships.',
   'View your order', '/track-order/', false),
  ('order_shipped', 'Your order is on its way', 'Your tracking details are inside.', 'Your order has shipped',
   E'Your perfume has left our shop. You can follow the parcel with the details below.',
   'Track your order', '/track-order/', false),
  ('order_delivered', 'Your order was delivered', 'We hope you enjoy it.', 'Your order was delivered',
   E'We hope you enjoy your new fragrance. If anything is not right with your order, reply to this email and we will help.',
   'View your order', '/track-order/', true),
  ('order_cancelled', 'Your order was cancelled', 'Details of your cancelled order.', 'Your order was cancelled',
   E'Your order has been cancelled. If you paid online, the refund goes back to the way you paid and usually arrives in 5 to 7 working days.\n\nIf you did not expect this, reply to this email and we will help.',
   'View your order', '/track-order/', false),
  ('welcome', 'Welcome to Saudagar Perfumers', 'New perfumes and offers, sent to your inbox.', 'Thank you for staying in touch',
   E'You will be among the first to hear about new perfumes and offers from our shop in Anakapalle.\n\nUntil then, here are our signature fragrances.',
   'Visit the shop', '/shop/', true)
on conflict (key) do nothing;

insert into public.email_campaigns (name, audience, ramp, subject, preheader, heading, body, button_label, button_path, button2_label, button2_path, show_products)
select 'New website launch', 'everyone', '{50,100,200,300,350,400}',
  'Our new website is here', 'Your account and past orders have moved with us.', 'Welcome to our new website',
  E'Saudagar Perfumers has a new website, made to be faster and easier to use. If you had an account with us, it has moved along with your past orders.\n\nTo sign in for the first time, set a new password using the same email address, or choose Continue with Google on the sign-in page.\n\nIf you ordered without an account, you can follow your order at any time with your order number and email address.',
  'Set your new password', '/my-account/lost-password/', 'Track an order', '/track-order/', true
where not exists (select 1 from public.email_campaigns);

notify pgrst, 'reload schema';
