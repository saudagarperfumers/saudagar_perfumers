import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { renderEmail, samplesFrom, type EmailContent, type EmailOrder, type EmailProduct, type EmailSamples } from '../../../supabase/functions/_shared/email';
import { supabase, SUPABASE_URL } from '../../lib/supabase';
import { throwIf } from '../catalog/api';
import { toFriendlyError } from '../../lib/errors';
import { invokeFunction } from '../../lib/razorpay';
import { useBlock } from '../../cms/useSite';
import { paths } from '../../app/paths';
import { campaignDays, parseRamp } from '../emails/plan';
import { SHOP_PLACES } from '../cms/SchemaForm';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { FieldShell, TextArea, TextInput, Toggle } from '../ui/Field';
import { PageHeader, Panel } from '../ui/PageHeader';

interface Template extends EmailContent {
  key: string;
  is_active: boolean;
}
type Audience = 'subscribers' | 'buyers' | 'everyone';
interface Campaign extends EmailContent {
  id: string;
  name: string;
  audience: Audience;
  ramp: number[];
  status: 'draft' | 'running' | 'paused' | 'done';
}
interface Overview {
  used: number;
  waiting: number;
  failed: number;
  unsubscribed: number;
  hold: { until: string; reason: string } | null;
  audiences: Record<Audience, number>;
  campaigns: Record<string, { total: number; sent: number; failed: number; skipped: number }>;
}
type Draft = (Template & { id?: undefined }) | (Campaign & { key?: undefined });

const AUTOMATIC: Record<string, { name: string; when: string }> = {
  password_reset: { name: 'Password reset', when: 'Someone asks for a new password' },
  order_placed: { name: 'Order received', when: 'An order is placed (online orders: once paid)' },
  order_shipped: { name: 'Order shipped', when: 'You mark an order shipped' },
  order_delivered: { name: 'Order delivered', when: 'An order is marked delivered' },
  order_cancelled: { name: 'Order cancelled', when: 'A paid or cash-on-delivery order is cancelled' },
  welcome: { name: 'Welcome', when: 'Someone signs up under Stay in touch' },
};
const AUDIENCE: Record<Audience, string> = { subscribers: 'Stay in touch sign-ups', buyers: 'Everyone who has ordered', everyone: 'All customers and sign-ups' };
const STATUS = { draft: 'Not started', running: 'Sending', paused: 'Paused', done: 'Finished' } as const;
const PLACES = [...SHOP_PLACES, { value: paths.login(), label: 'Sign in' }, { value: paths.forgotPassword, label: 'Set a new password' }, { value: paths.page('contact-us'), label: 'Contact us' }];
const CONTENT: (keyof EmailContent)[] = ['subject', 'preheader', 'heading', 'body', 'button_label', 'button_path', 'button2_label', 'button2_path', 'show_products'];

const SAMPLE_ORDER: EmailOrder = {
  order_number: 'SP-1024',
  payment_method: 'COD',
  total: 1498,
  items: [
    { product_name: 'Black Code', variant_label: '50 ml', qty: 1, line_total: 799, line_type: 'item' },
    { product_name: 'Ocean Blue', variant_label: '50 ml', qty: 1, line_total: 699, line_type: 'item' },
    { product_name: 'White Code', variant_label: '5 ml sample', qty: 1, line_total: 0, line_type: 'sample' },
  ],
};
const sampleOrder = (key?: string): EmailOrder | null =>
  !key?.startsWith('order_') ? null : key === 'order_shipped' ? { ...SAMPLE_ORDER, courier_name: 'India Post', tracking_number: 'EA123456789IN', tracking_url: 'https://www.indiapost.gov.in' } : SAMPLE_ORDER;

/** Admin → Emails: the sending switch, the wording of every email with a live preview, and campaigns. */
export default function EmailsPage() {
  const qc = useQueryClient();
  const brand = useBlock<Record<string, string>>('brand') || {};
  const [selected, setSelected] = useState('password_reset');
  const [ask, setAsk] = useState<'on' | 'off' | null>(null);

  const templates = useQuery({
    queryKey: ['admin', 'emails', 'templates'],
    queryFn: async () => (await throwIf(supabase.from('email_templates').select('*'))) as unknown as Template[],
  });
  const campaigns = useQuery({
    queryKey: ['admin', 'emails', 'campaigns'],
    queryFn: async () => (await throwIf(supabase.from('email_campaigns').select('*').order('created_at', { ascending: false }))) as unknown as Campaign[],
    refetchInterval: 60_000,
  });
  const overview = useQuery({
    queryKey: ['admin', 'emails', 'overview'],
    queryFn: async () => (await throwIf(supabase.rpc('email_overview'))) as unknown as Overview,
    refetchInterval: 60_000,
  });
  const frame = useQuery({
    queryKey: ['admin', 'emails', 'frame'],
    queryFn: async () => {
      const [settings, products] = await Promise.all([
        throwIf(supabase.from('settings').select('key, value').or('key.like.email.%,key.like.samples.%')),
        throwIf(supabase.from('products').select('slug, name, min_price, product_media(url, kind, position)').eq('is_featured', true).eq('is_active', true).order('name').limit(4)),
      ]);
      const s = Object.fromEntries((settings as { key: string; value: unknown }[]).map((r) => [r.key, r.value]));
      const copies = (s['email.image_copies'] ?? {}) as Record<string, string>;
      return {
        enabled: s['email.enabled'] === true,
        siteUrl: String(s['email.site_url'] ?? ''),
        samples: samplesFrom(s),
        products: (products as unknown as { slug: string; name: string; min_price: number; product_media: { url: string; kind: string; position: number }[] }[]).flatMap((p): EmailProduct[] => {
          const image = p.product_media.filter((m) => m.kind === 'image').sort((a, b) => a.position - b.position)[0];
          return image ? [{ slug: p.slug, name: p.name, price: p.min_price, image: copies[image.url] ?? image.url }] : [];
        }),
      };
    },
  });
  const mailbox = useQuery({
    queryKey: ['admin', 'emails', 'mailbox'],
    queryFn: () => invokeFunction<{ from: string | null; problem: string | null }>('email', { action: 'status' }),
    retry: false,
    staleTime: 5 * 60_000,
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'emails'] });
  const failed = templates.error || campaigns.error || overview.error || frame.error;
  if (failed) return <p role="alert" className="text-[14px] text-rose-700">{toFriendlyError(failed)}</p>;
  if (!templates.data || !campaigns.data || !overview.data || !frame.data) return <p className="text-[14px] text-[#4A4A4A]">Loading…</p>;

  const o = overview.data;
  const on = frame.data.enabled;
  const current: Draft | undefined = templates.data.find((t) => t.key === selected) ?? campaigns.data.find((c) => c.id === selected) ?? templates.data[0];

  const setEnabled = async (value: boolean) => {
    try {
      if (value && mailbox.data?.problem !== null) throw new Error(mailbox.data?.problem ?? 'The mailbox could not be checked. Try again in a minute.');
      await throwIf(supabase.from('settings').update({ value: value as never }).eq('key', 'email.enabled'));
      await refresh();
      toast.success(value ? 'Emails are on.' : 'Emails are off. Nothing goes out to customers.');
    } catch (err) {
      toast.error(toFriendlyError(err));
    }
  };

  const addCampaign = async () => {
    try {
      const row = (await throwIf(
        supabase
          .from('email_campaigns')
          .insert({ name: 'New campaign', subject: 'News from Saudagar Perfumers', heading: 'News from our shop', body: 'Write your message here.', button_label: 'Visit the shop', button_path: paths.shop, ramp: [400] })
          .select()
          .single(),
      )) as unknown as Campaign;
      await refresh();
      setSelected(row.id);
    } catch (err) {
      toast.error(toFriendlyError(err));
    }
  };

  const item = (id: string, name: string, note: string) => (
    <li key={id}>
      <button
        type="button"
        aria-current={current && (current.key ?? current.id) === id ? 'true' : undefined}
        onClick={() => setSelected(id)}
        className={`w-full text-left px-4 py-3 border-b border-[#EDE9E0] ${(current?.key ?? current?.id) === id ? 'bg-[#F4F0E6]' : 'hover:bg-[#FAF8F4]'}`}
      >
        <span className="block text-[14px] font-semibold text-[#141414]">{name}</span>
        <span className="block text-[13px] text-[#4F4F4F]">{note}</span>
      </button>
    </li>
  );

  return (
    <div className="pb-24">
      <PageHeader title="Emails" description="What customers receive by email: password resets, order updates, the welcome email and campaigns. Everything carries your logo and footer." />

      <Panel
        title={on ? 'Emails are on' : 'Emails are off'}
        description={on ? 'Customers receive the emails switched on below.' : 'Nothing goes out to customers. You can still send tests to yourself.'}
        action={<Toggle checked={on} onChange={(v) => setAsk(v ? 'on' : 'off')} label="Send emails to customers" />}
      >
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 text-[14px]">
          {(
            [
              ['Sent from', mailbox.data?.from ?? (mailbox.isLoading ? 'Checking…' : 'Not connected')],
              ['Last 24 hours', `${o.used} emails (campaigns stop at 400)`],
              ['Waiting', String(o.waiting)],
              ['Failed this week', String(o.failed)],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-[13px] text-[#4F4F4F]">{k}</dt>
              <dd className="font-semibold text-[#141414] break-words">{v}</dd>
            </div>
          ))}
        </dl>
        {(mailbox.data?.problem || mailbox.error || o.hold) && (
          <p role="alert" className="mt-4 px-3 py-2 text-[13.5px] bg-amber-50 border border-amber-200 text-amber-900">
            {mailbox.data?.problem ?? (mailbox.error ? toFriendlyError(mailbox.error) : `Waiting until ${new Date(o.hold!.until).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}: ${o.hold!.reason}`)}
          </p>
        )}
      </Panel>

      <div className="mt-5 grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)] items-start">
        <nav aria-label="Emails" className="border border-[#E0DBD1] bg-white">
          <h2 className="px-4 py-3 bg-[#FAF8F4] border-b border-[#E0DBD1] text-[14px] font-semibold normal-case tracking-normal">Automatic</h2>
          <ul>
            {Object.entries(AUTOMATIC).map(([key, a]) => item(key, a.name, templates.data.find((t) => t.key === key)?.is_active ? 'On' : 'Switched off'))}
          </ul>
          <div className="px-4 py-2 bg-[#FAF8F4] border-b border-[#E0DBD1] flex items-center justify-between">
            <h2 className="text-[14px] font-semibold normal-case tracking-normal">Campaigns</h2>
            <Button size="sm" variant="ghost" onClick={addCampaign}><Plus size={14} aria-hidden /> Add</Button>
          </div>
          <ul>{campaigns.data.map((c) => item(c.id, c.name, STATUS[c.status]))}</ul>
        </nav>
        {current && (
          <Editor key={current.key ?? current.id} saved={current} brand={brand} frame={frame.data} overview={o} on={on} mailbox={mailbox.data?.from ?? null} refresh={refresh} onDeleted={() => setSelected('password_reset')} />
        )}
      </div>

      <ConfirmDialog
        open={ask !== null}
        onOpenChange={(open) => !open && setAsk(null)}
        title={ask === 'on' ? 'Start sending emails to customers?' : 'Stop all emails?'}
        description={
          ask === 'on'
            ? 'From now on, customers get password reset, order and welcome emails. Campaigns still wait until you start each one. Orders from before now get no email.'
            : 'Customers will not get password reset or order emails, and a running campaign waits.'
        }
        confirmLabel={ask === 'on' ? 'Start sending' : 'Stop emails'}
        danger={ask === 'off'}
        onConfirm={() => setEnabled(ask === 'on')}
      />
    </div>
  );
}

/** The email at its real width (computer or phone), shrunk to fit the column instead of squeezed. */
function Preview({ html, width }: { html: string; width: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(width);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setRoom(entry.contentRect.width));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);
  const scale = Math.min(1, room / width);
  return (
    <div ref={box} className="h-[720px] overflow-hidden">
      <iframe title="Email preview" sandbox="" srcDoc={html} style={{ width, height: 720 / scale, transform: `scale(${scale})` }} className="block max-w-none origin-top-left bg-white border border-[#E0DBD1]" />
    </div>
  );
}

function Editor({ saved, brand, frame, overview, on, mailbox, refresh, onDeleted }: {
  saved: Draft;
  brand: Record<string, string>;
  frame: { siteUrl: string; products: EmailProduct[]; samples: EmailSamples | null };
  overview: Overview;
  on: boolean;
  mailbox: string | null;
  refresh: () => Promise<void>;
  onDeleted: () => void;
}) {
  const savedCampaign = 'ramp' in saved ? saved : null;
  const savedRamp = savedCampaign?.ramp.join(', ') ?? '';
  const [draft, setDraft] = useState<Draft>(saved);
  const [ramp, setRamp] = useState(savedRamp);
  const [busy, setBusy] = useState<'save' | 'test' | 'state' | null>(null);
  const [ask, setAsk] = useState<'start' | 'delete' | null>(null);
  const [phone, setPhone] = useState(false);
  const campaign = 'ramp' in draft ? draft : null;
  const isReset = draft.key === 'password_reset';
  const isOrder = !!draft.key?.startsWith('order_');
  const withUnsubscribe = !!campaign || draft.key === 'welcome';
  const plan = campaign ? parseRamp(ramp) : null;
  const progress = campaign ? overview.campaigns[campaign.id] : undefined;
  // The status moves on its own (sending → finished); everything else changes only here.
  const status = savedCampaign?.status;

  const dirty = CONTENT.some((k) => draft[k] !== saved[k]) || (campaign && savedCampaign ? campaign.name !== savedCampaign.name || campaign.audience !== savedCampaign.audience || ramp !== savedRamp : (draft as Template).is_active !== (saved as Template).is_active);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const set = (patch: Partial<Template & Campaign>) => setDraft((d) => ({ ...d, ...patch }) as Draft);
  const html = useMemo(
    () =>
      renderEmail({
        content: draft,
        brand,
        siteUrl: frame.siteUrl,
        logo: `${SUPABASE_URL}/storage/v1/object/public/media/email/logo.png`,
        products: frame.products,
        samples: frame.samples,
        toName: 'Asha',
        order: sampleOrder(draft.key),
        unsubscribeUrl: withUnsubscribe ? `${frame.siteUrl}/unsubscribe/` : undefined,
      }).html,
    [draft, brand, frame, withUnsubscribe],
  );

  const run = async (what: 'save' | 'test' | 'state', job: () => Promise<string>) => {
    setBusy(what);
    try {
      toast.success(await job());
      await refresh();
    } catch (err) {
      toast.error(toFriendlyError(err));
    } finally {
      setBusy(null);
    }
  };
  const save = () =>
    run('save', async () => {
      if (!draft.subject.trim()) throw new Error('Enter a subject.');
      const content = Object.fromEntries(CONTENT.map((k) => [k, draft[k]]));
      const stamp = { updated_at: new Date().toISOString() };
      if (!campaign) {
        const t = draft as Template;
        await throwIf(supabase.from('email_templates').update({ ...content, ...stamp, is_active: t.is_active } as never).eq('key', t.key));
      } else {
        if (!campaign.name.trim()) throw new Error('Give the campaign a name.');
        if (!plan) throw new Error('Emails per day: numbers from 1 to 400 with commas between them, e.g. 50, 100, 200.');
        await throwIf(supabase.from('email_campaigns').update({ ...content, ...stamp, name: campaign.name.trim(), audience: campaign.audience, ramp: plan } as never).eq('id', campaign.id));
        setRamp(plan.join(', '));
        set({ name: campaign.name.trim(), ramp: plan });
      }
      return 'Saved.';
    });
  const test = () =>
    run('test', async () => {
      const { to } = await invokeFunction<{ to: string }>('email', { action: 'test', content: draft, order: sampleOrder(draft.key), unsubscribe: withUnsubscribe });
      return `Test sent to ${to}.`;
    });
  const start = () => run('state', async () => `Started: ${(await invokeFunction<{ queued: number }>('email', { action: 'start', campaign_id: saved.id })).queued} people will get this email.`);
  const pause = (paused: boolean) =>
    run('state', async () => {
      await throwIf(supabase.rpc('email_pause_campaign', { p_campaign: saved.id!, p_paused: paused }));
      return paused ? 'Paused.' : 'Sending again.';
    });
  const remove = () =>
    run('state', async () => {
      await throwIf(supabase.from('email_campaigns').delete().eq('id', saved.id!));
      onDeleted();
      return 'Campaign deleted.';
    });

  const people = campaign ? overview.audiences[campaign.audience] : 0;
  const placeField = (n: '' | '2') => {
    const label = `button${n}_label` as const;
    const path = `button${n}_path` as const;
    const fixed = n === '' && (isReset || isOrder);
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldShell label={n ? 'Second button' : 'Button'} htmlFor={label} help={n ? 'Leave empty for none.' : undefined}>
          <TextInput id={label} maxLength={40} value={draft[label]} onChange={(e) => set({ [label]: e.target.value })} />
        </FieldShell>
        <FieldShell label="Opens" htmlFor={path}>
          {fixed ? (
            <p id={path} className="py-2 text-[14px] text-[#4F4F4F]">{isReset ? 'The customer’s own reset link' : 'The customer’s own order'}</p>
          ) : (
            <select id={path} value={draft[path]} onChange={(e) => set({ [path]: e.target.value })} className="w-full px-3 py-2 border border-[#C4C1B9] bg-white text-[14px] text-tk-ink outline-none focus:border-tk-ink">
              {!PLACES.some((p) => p.value === draft[path]) && <option value={draft[path]}>{draft[path]}</option>}
              {PLACES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          )}
        </FieldShell>
      </div>
    );
  };

  return (
    <div className="grid gap-5 xl:grid-cols-2 items-start min-w-0">
      <div className="space-y-5 min-w-0">
        {campaign && status && (
          <Panel title="Sending" description={`${STATUS[status]}${progress ? `: ${progress.sent} of ${progress.total} sent${progress.failed ? `, ${progress.failed} failed` : ''}${progress.skipped ? `, ${progress.skipped} unsubscribed` : ''}` : ''}`}>
            <div className="space-y-4">
              <FieldShell label="Name" htmlFor="c-name" help="Only you see this.">
                <TextInput id="c-name" maxLength={80} value={campaign.name} onChange={(e) => set({ name: e.target.value })} />
              </FieldShell>
              <FieldShell label="Send to" htmlFor="c-audience" help="People who unsubscribed are always left out.">
                <select id="c-audience" disabled={status !== 'draft'} value={campaign.audience} onChange={(e) => set({ audience: e.target.value as Audience })} className="w-full px-3 py-2 border border-[#C4C1B9] bg-white text-[14px] text-tk-ink outline-none focus:border-tk-ink disabled:opacity-60">
                  {(Object.keys(AUDIENCE) as Audience[]).map((a) => <option key={a} value={a}>{`${AUDIENCE[a]} (${overview.audiences[a]})`}</option>)}
                </select>
              </FieldShell>
              <FieldShell
                label="Emails per day"
                htmlFor="c-ramp"
                error={plan ? undefined : 'Numbers from 1 to 400 with commas between them, e.g. 50, 100, 200.'}
                help={`Day 1, day 2 and so on; the last number repeats.${status === 'draft' && plan && people ? ` ${people} people take ${campaignDays(people, plan)} days.` : ''} Sent between 10 am and 8 pm, latest buyers first.`}
              >
                <TextInput id="c-ramp" value={ramp} invalid={!plan} onChange={(e) => setRamp(e.target.value)} />
              </FieldShell>
              <div className="flex flex-wrap gap-2">
                {status === 'draft' && <Button onClick={() => setAsk('start')} busy={busy === 'state'} disabled={dirty || !on || !people}>Start campaign</Button>}
                {status === 'running' && <Button variant="secondary" onClick={() => pause(true)} busy={busy === 'state'}>Pause</Button>}
                {status === 'paused' && <Button onClick={() => pause(false)} busy={busy === 'state'}>Continue</Button>}
                {status === 'draft' && <Button variant="ghost" onClick={() => setAsk('delete')}>Delete</Button>}
              </div>
              {status === 'draft' && (dirty || !on || !people) && (
                <p className="text-[13px] text-[#4F4F4F]">{!on ? 'Switch emails on above before starting.' : dirty ? 'Save your changes before starting.' : 'Nobody is in this group yet.'}</p>
              )}
            </div>
          </Panel>
        )}
        <Panel
          title={draft.key ? AUTOMATIC[draft.key].name : 'Message'}
          description={draft.key ? `Sent when: ${AUTOMATIC[draft.key].when.charAt(0).toLowerCase()}${AUTOMATIC[draft.key].when.slice(1)}.` : undefined}
          action={draft.key && !isReset ? <Toggle checked={(draft as Template).is_active} onChange={(v) => set({ is_active: v })} label={`Send the ${AUTOMATIC[draft.key].name} email`} /> : undefined}
        >
          <div className="space-y-4">
            <FieldShell label="Subject" htmlFor="e-subject" help={isOrder ? 'The order number is added at the end.' : undefined}>
              <TextInput id="e-subject" maxLength={150} value={draft.subject} onChange={(e) => set({ subject: e.target.value })} />
            </FieldShell>
            <FieldShell label="Preview line" htmlFor="e-pre" help="The grey text next to the subject in the inbox.">
              <TextInput id="e-pre" maxLength={150} value={draft.preheader} onChange={(e) => set({ preheader: e.target.value })} />
            </FieldShell>
            <FieldShell label="Heading" htmlFor="e-heading">
              <TextInput id="e-heading" maxLength={120} value={draft.heading} onChange={(e) => set({ heading: e.target.value })} />
            </FieldShell>
            <FieldShell label="Message" htmlFor="e-body" help="Leave an empty line between paragraphs. “Hello” and the customer’s first name are added when we know it.">
              <TextArea id="e-body" rows={9} maxLength={5000} value={draft.body} onChange={(e) => set({ body: e.target.value })} />
            </FieldShell>
            {placeField('')}
            {placeField('2')}
            <div className="flex items-center justify-between gap-4">
              <span className="text-[13.5px] font-semibold text-[#222222]">Show the free sample offer and signature fragrances</span>
              <Toggle checked={draft.show_products} onChange={(v) => set({ show_products: v })} label="Show the free sample offer and signature fragrances" />
            </div>
          </div>
        </Panel>
      </div>

      <div className="min-w-0 xl:sticky xl:top-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Preview size" className="flex">
            {([[false, 'Computer'], [true, 'Phone']] as const).map(([v, l]) => (
              <button key={l} type="button" aria-pressed={phone === v} onClick={() => setPhone(v)} className={`px-3 py-1.5 text-[13.5px] border ${phone === v ? 'bg-tk-ink text-white border-tk-ink' : 'bg-white border-[#C4C1B9] hover:border-tk-ink'}`}>{l}</button>
            ))}
          </div>
          <Button size="sm" variant="secondary" onClick={test} busy={busy === 'test'} disabled={!mailbox}>Send me a test</Button>
          <span className="text-[13px] text-[#4F4F4F]">{mailbox ? `Goes to ${mailbox} only` : 'Available once the mailbox is connected'}</span>
        </div>
        <Preview html={html} width={phone ? 375 : 700} />
      </div>

      {dirty && (
        <div className="fixed bottom-0 inset-x-0 lg:left-[240px] z-30 bg-white border-t border-[#E2E0DB] px-4 sm:px-8 py-3 flex items-center justify-between gap-3">
          <p className="text-[13.5px] text-[#3F3F3F]">Unsaved changes</p>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => { setDraft(saved); setRamp(savedRamp); }}>Discard</Button>
            <Button onClick={save} busy={busy === 'save'}>Save email</Button>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={ask !== null}
        onOpenChange={(open) => !open && setAsk(null)}
        title={ask === 'start' ? `Send this to ${people} people?` : 'Delete this campaign?'}
        description={ask === 'start' ? 'It goes out a little every day by your plan. You can pause it any time, but an email that was sent cannot be taken back.' : 'It has not been sent to anyone.'}
        confirmLabel={ask === 'start' ? 'Start sending' : 'Delete'}
        danger={ask === 'delete'}
        onConfirm={() => (ask === 'start' ? start() : remove())}
      />
    </div>
  );
}
