// Sends the store's emails through its own mailbox (SMTP_* secrets). Who may call it, and for what:
//   database, every minute (x-hook-secret)   {action: 'process'}            the next emails in the queue
//   Supabase Auth (signed "send email" hook)                                password reset links
//   an admin (JWT)                           {action: 'status'}             does the mailbox accept our login?
//                                            {action: 'test', content, …}   one email, only to the shop's own addresses
//                                            {action: 'start', campaign_id} checks, then queues a campaign
//   a mail app's own unsubscribe button      POST ?u=<token>
// All limits are in the database (0052_emails.sql, email_claim).
import nodemailer from 'npm:nodemailer@6.9.16';
import type { SupabaseClient } from 'jsr:@supabase/supabase-js@2';
import { CORS, caller, fail, friendly, fromHook, json, safeEqual, serviceClient } from '../_shared/razorpay.ts';
import { renderEmail, samplesFrom, type EmailContent, type EmailInput, type EmailOrder, type EmailProduct } from '../_shared/email.ts';

const env = (name: string) => (Deno.env.get(name) ?? '').trim();
const LOGO = `${env('SUPABASE_URL')}/storage/v1/object/public/media/email/logo.png`;

function mailbox() {
  const user = env('SMTP_USER');
  const pass = env('SMTP_PASS').replace(/\s/g, '');
  if (!user || !pass) return null;
  const port = Number(env('SMTP_PORT') || 465);
  return {
    user,
    transport: nodemailer.createTransport({
      host: env('SMTP_HOST') || 'smtp.gmail.com',
      port,
      secure: port === 465,
      auth: { user, pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    }),
  };
}
type Mailbox = NonNullable<ReturnType<typeof mailbox>>;
type Frame = Pick<EmailInput, 'brand' | 'siteUrl' | 'logo' | 'products' | 'samples'>;

async function loadFrame(db: SupabaseClient): Promise<Frame> {
  const [brand, settings, products] = await Promise.all([
    db.from('site_blocks').select('value').eq('key', 'brand').maybeSingle(),
    db.from('settings').select('key, value').or('key.in.(email.site_url,email.image_copies),key.like.samples.%'),
    db.from('products').select('slug, name, min_price, product_media(url, kind, position)').eq('is_featured', true).eq('is_active', true).order('name').limit(4),
  ]);
  for (const r of [brand, settings, products]) if (r.error) throw r.error;
  const setting = Object.fromEntries((settings.data ?? []).map((s) => [s.key, s.value]));
  const copies = (setting['email.image_copies'] ?? {}) as Record<string, string>;
  return {
    brand: brand.data?.value ?? {},
    siteUrl: String(setting['email.site_url'] ?? '').replace(/\/+$/, ''),
    logo: LOGO,
    samples: samplesFrom(setting),
    products: (products.data ?? []).flatMap((p): EmailProduct[] => {
      const media = (p.product_media as { url: string; kind: string; position: number }[]).filter((m) => m.kind === 'image').sort((a, b) => a.position - b.position)[0];
      return media ? [{ slug: p.slug, name: p.name, price: p.min_price, image: copies[media.url] ?? media.url }] : [];
    }),
  };
}

async function deliver(box: Mailbox, frame: Frame, to: string, mail: Omit<EmailInput, keyof Frame>, oneClick?: string) {
  const { subject, html, text } = renderEmail({ ...frame, ...mail });
  await box.transport.sendMail({
    from: { name: frame.brand.name || 'Saudagar Perfumers', address: box.user },
    replyTo: frame.brand.support_email || undefined,
    to: { name: '', address: to },
    subject,
    html,
    text,
    headers: oneClick ? { 'List-Unsubscribe': `<${oneClick}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : undefined,
  });
}

/** What a sending error means for the queue. */
function verdict(err: unknown): { result: 'retry' | 'failed' | 'hold'; error: string; hold: number } {
  const e = err as { code?: string; responseCode?: number; response?: string; message?: string };
  const text = e.response || e.message || String(err);
  if (e.code === 'EAUTH') return { result: 'hold', error: 'The mailbox password was not accepted. Create a new app password and connect it again.', hold: 30 };
  if (/quota|limit exceeded|too many|5\.4\.5|4\.7\.0|5\.7\.1.*(spam|unusual)/i.test(text)) return { result: 'hold', error: `The mailbox is over its limit: ${text}`, hold: 240 };
  if ((e.responseCode ?? 0) >= 500) return { result: 'failed', error: text, hold: 0 };
  return { result: 'retry', error: text, hold: 0 };
}

async function finish(db: SupabaseClient, id: string, err?: unknown) {
  const v = err === undefined ? null : verdict(err);
  const { error } = await db.rpc('email_finish', { p_id: id, p_result: v?.result ?? 'sent', p_error: v?.error ?? null, p_hold_minutes: v?.hold ?? 0 });
  if (error) console.error('email_finish', id, error.message);
  return v;
}

interface Queued {
  id: string;
  kind: string;
  to_email: string;
  to_name: string | null;
  order_id: string | null;
  campaign_id: string | null;
}

async function processQueue(db: SupabaseClient) {
  const box = mailbox();
  if (!box) return json({ sent: 0, reason: 'The mailbox is not connected.' });
  const { data, error } = await db.rpc('email_claim', { p_limit: 5 });
  if (error) throw error;
  const rows = (data ?? []) as Queued[];
  if (!rows.length) return json({ sent: 0 });

  let sent = 0;
  let stopped: unknown;
  const frame = await loadFrame(db).catch((err) => ((stopped = err), null));
  for (const row of rows) {
    if (stopped || !frame) {
      await finish(db, row.id, stopped);
      continue;
    }
    try {
      const table = row.campaign_id ? db.from('email_campaigns').select('*').eq('id', row.campaign_id) : db.from('email_templates').select('*').eq('key', row.kind);
      const [content, contact, order] = await Promise.all([
        table.maybeSingle(),
        db.from('email_contacts').select('token').eq('email', row.to_email).maybeSingle(),
        row.order_id
          ? db.from('orders').select('id, user_id, order_number, payment_method, total, courier_name, tracking_number, tracking_url, order_items(product_name, variant_label, qty, line_total, line_type, position)').eq('id', row.order_id).maybeSingle()
          : null,
      ]);
      if (content.error || contact.error || order?.error) throw content.error ?? contact.error ?? order?.error;
      if (!content.data) throw Object.assign(new Error('The wording for this email no longer exists.'), { responseCode: 550 });
      const o = order?.data;
      const optional = row.kind === 'campaign' || row.kind === 'welcome';
      const token = contact.data?.token;
      if (optional && !token) throw new Error('No unsubscribe link for this address yet.');
      await deliver(
        box,
        frame,
        row.to_email,
        {
          content: content.data as EmailContent,
          toName: row.to_name,
          order: o ? ({ ...o, items: [...o.order_items].sort((a, b) => a.position - b.position) } as unknown as EmailOrder) : null,
          buttonUrl: o ? `${frame.siteUrl}${o.user_id ? `/my-account/view-order/${o.id}/` : `/track-order/?order=${encodeURIComponent(o.order_number)}`}` : undefined,
          unsubscribeUrl: optional ? `${frame.siteUrl}/unsubscribe/?u=${token}` : undefined,
        },
        optional ? `${env('SUPABASE_URL')}/functions/v1/email?u=${token}` : undefined,
      );
      await finish(db, row.id);
      sent += 1;
    } catch (err) {
      const v = await finish(db, row.id, err);
      console.error('email', row.id, row.kind, v?.error);
      if (v?.result === 'hold') stopped = err; // the rest of this batch would fail the same way
    }
  }
  box.transport.close();
  return json({ sent, of: rows.length });
}

/** Standard Webhooks signature, as Supabase Auth sends it. */
async function signedByAuth(req: Request, body: string): Promise<boolean> {
  const secret = env('SEND_EMAIL_HOOK_SECRET').replace(/^v1,/, '').replace(/^whsec_/, '');
  const id = req.headers.get('webhook-id') ?? '';
  const stamp = req.headers.get('webhook-timestamp') ?? '';
  if (!secret || !id || !(Math.abs(Date.now() / 1000 - Number(stamp)) < 300)) return false;
  const key = await crypto.subtle.importKey('raw', Uint8Array.from(atob(secret), (c) => c.charCodeAt(0)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${id}.${stamp}.${body}`)));
  const expected = `v1,${btoa(String.fromCharCode(...mac))}`;
  return (req.headers.get('webhook-signature') ?? '').split(' ').some((s) => safeEqual(s, expected));
}

// Auth shows the sentence to the customer only when the answer itself is a 200.
const hookError = (message: string, status = 500) => json({ error: { http_code: status, message } });

/** Sign-in emails. The link is only ever in the email: not stored, not logged. */
async function authEmail(db: SupabaseClient, raw: string) {
  const { user, email_data: d } = JSON.parse(raw) as {
    user: { email: string; user_metadata?: { full_name?: string } };
    email_data: { token_hash: string; redirect_to: string; email_action_type: string };
  };
  // Sign-up needs no confirmation and the site never changes a sign-in email, so a reset is the only one it asks for.
  if (d.email_action_type !== 'recovery') return hookError('This email is not available.', 400);
  const box = mailbox();
  if (!box) return hookError('Emails are not switched on yet. Please contact us and we will help you sign in.', 503);
  const [log, content, frame] = await Promise.all([
    db.rpc('email_log_direct', { p_kind: 'password_reset', p_email: user.email }),
    db.from('email_templates').select('*').eq('key', 'password_reset').single(),
    loadFrame(db),
  ]);
  if (log.error) return hookError(friendly(log.error), 503);
  // Straight to the shop's own page, which uses the code only when the new password is saved (a mail app that opens
  // links to scan them can't use it up). Auth has already checked redirect_to against its list of allowed addresses.
  const page = /^https?:\/\/[^/]+\/reset-password\/?$/.test(d.redirect_to) ? d.redirect_to : `${frame.siteUrl}/reset-password/`;
  const link = `${page}#reset=${encodeURIComponent(d.token_hash)}`;
  const sending = (async () => {
    try {
      if (content.error) throw content.error;
      await deliver(box, frame, user.email, { content: content.data as EmailContent, toName: user.user_metadata?.full_name, buttonUrl: link });
      await finish(db, log.data as string);
      return true;
    } catch (err) {
      console.error('password email', (await finish(db, log.data as string, err))?.error);
      return false;
    }
  })();
  // Auth waits 5 seconds at most; a slow mailbox finishes in the background.
  (globalThis as unknown as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime?.waitUntil(sending);
  const done = await Promise.race([sending, new Promise<null>((r) => setTimeout(() => r(null), 3500))]);
  return done === false ? hookError("We couldn't send the email just now. Please try again in a few minutes.", 503) : json({});
}

async function checkLogin(box: Mailbox | null): Promise<string | null> {
  if (!box) return 'The mailbox is not connected yet.';
  try {
    await box.transport.verify();
    return null;
  } catch (err) {
    return verdict(err).error;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return fail('Use POST.', 405);
  const db = serviceClient();
  try {
    const token = new URL(req.url).searchParams.get('u');
    if (token) {
      if (/^[0-9a-f-]{36}$/i.test(token)) {
        const { error } = await db.rpc('email_unsubscribe', { p_token: token });
        if (error) throw error;
      }
      return json({ ok: true });
    }

    const raw = await req.text();
    if (req.headers.has('webhook-signature')) {
      if (!(await signedByAuth(req, raw))) return fail('Not allowed.', 401);
      return await authEmail(db, raw);
    }
    const body = JSON.parse(raw || '{}') as Record<string, unknown>;
    if (fromHook(req)) return body.action === 'process' ? await processQueue(db) : fail('Not allowed.', 403);

    const user = await caller(req);
    if (!user) return fail('Your session has expired. Please sign in again.', 401);
    const { data: isAdmin } = await user.client.rpc('is_admin');
    if (!isAdmin) return fail('Only admins can manage emails.', 403);
    const box = mailbox();

    if (body.action === 'status') return json({ from: box?.user ?? null, problem: await checkLogin(box) });

    if (body.action === 'test') {
      const frame = await loadFrame(db);
      // Only the shop's own addresses, so a test can never reach a customer.
      const to = body.to === 'support' ? frame.brand.support_email : box?.user;
      if (!box || !to) return fail('The mailbox is not connected yet.', 503);
      const { data: id, error } = await db.rpc('email_log_direct', { p_kind: 'test', p_email: to });
      if (error) return fail(friendly(error));
      const content = body.content as EmailContent;
      try {
        await deliver(box, frame, to, {
          content: { ...content, subject: `Test: ${content.subject}` },
          toName: 'Asha',
          order: (body.order as EmailOrder | undefined) ?? null,
          unsubscribeUrl: body.unsubscribe ? `${frame.siteUrl}/unsubscribe/` : undefined,
        });
        await finish(db, id as string);
        return json({ to });
      } catch (err) {
        return fail(`The test was not sent: ${(await finish(db, id as string, err))?.error}`, 502);
      }
    }

    if (body.action === 'start') {
      const problem = await checkLogin(box);
      if (problem) return fail(problem, 503);
      // Every button would open the old website if the domain has not moved yet.
      const { siteUrl } = await loadFrame(db);
      const page = await fetch(`${siteUrl}/`, { signal: AbortSignal.timeout(10_000) }).then((r) => (r.ok ? r.text() : ''), () => '');
      if (!page.includes('name="saudagar-store"')) return fail(`${siteUrl} does not show the new website yet, so the links in this email would open the wrong site. Start the campaign after the domain has moved.`, 409);
      const { data, error } = await db.rpc('email_start_campaign', { p_campaign: body.campaign_id });
      return error ? fail(friendly(error)) : json({ queued: data });
    }
    return fail('Unknown action.');
  } catch (err) {
    console.error('email', err instanceof Error ? err.message : JSON.stringify(err));
    return fail("The email service didn't answer. Please try again in a minute.", 500);
  }
});
