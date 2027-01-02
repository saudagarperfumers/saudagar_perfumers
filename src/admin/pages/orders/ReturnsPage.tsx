import { ListHead } from '../../ui/ListHead';
import { useEffect, useState } from 'react';
import { usePaged } from '../../../lib/paging';
import { Pager } from '../../ui/Pager';
import { ListTools, matches } from '../../ui/ListTools';
import { Link } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '../../../lib/supabase';
import { toFriendlyError } from '../../../lib/errors';
import { formatRupees as formatINR } from '../../../lib/money';
import { signedUrls } from '../../../lib/media/privateUpload';
import { invokeFunction } from '../../../lib/razorpay';
import { formatOrderDateTime } from '../../../storefront/orders/useOrders';
import { RETURN_REASONS } from '../../../storefront/orders/ReturnSection';
import { PageHeader } from '../../ui/PageHeader';
import { Button } from '../../ui/Button';
import { FieldShell, TextArea, TextInput } from '../../ui/Field';
import { Modal } from '../../ui/Modal';
import { MediaPreview } from '../../ui/MediaField';
import { rpc, throwIf } from '../../catalog/api';

interface ReturnRow {
  id: string;
  order_id: string;
  status: string;
  reason: string;
  details: string | null;
  items: { order_item_id: string; qty: number }[];
  media: string[];
  customer_note: string | null;
  return_method: string | null;
  return_courier: string | null;
  return_tracking: string | null;
  stock_decision: string | null;
  resolution: string | null;
  refund_amount: number | null;
  replacement_order_id: string | null;
  created_at: string;
  order: {
    id: string;
    order_number: string;
    customer_name: string | null;
    customer_phone: string | null;
    payment_method: string;
    payment_status: string;
    total: number;
    amount_refunded: number;
    order_items: { id: string; product_name: string; variant_label: string | null; qty: number; unit_price: number }[];
  };
}

const STATUS: Record<string, string> = {
  REQUESTED: 'New request',
  APPROVED: 'Approved',
  PICKUP_SCHEDULED: 'Pickup scheduled',
  IN_TRANSIT: 'Coming back',
  RECEIVED: 'Received',
  REFUNDED: 'Refunded',
  REPLACED: 'Replaced',
  REJECTED: 'Declined',
};
const REASON = Object.fromEntries(RETURN_REASONS.map((r) => [r.value, r.label]));
const FILTERS = ['REQUESTED', 'APPROVED', 'IN_TRANSIT', 'RECEIVED', ''];

export default function ReturnsPage() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState('REQUESTED');
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: rows = [], isLoading } = useQuery({
    queryKey: ['admin', 'returns', filter],
    queryFn: async () => {
      let q = supabase
        .from('returns')
        .select('*, order:orders!returns_order_id_fkey(id, order_number, customer_name, customer_phone, payment_method, payment_status, total, amount_refunded, order_items(id, product_name, variant_label, qty, unit_price))')
        .order('created_at', { ascending: false });
      if (filter === 'IN_TRANSIT') q = q.in('status', ['PICKUP_SCHEDULED', 'IN_TRANSIT']);
      else if (filter) q = q.eq('status', filter);
      return (await throwIf(q)) as unknown as ReturnRow[];
    },
  });
  const [search, setSearch] = useState('');
  const [reason, setReason] = useState('');
  const found = rows.filter((r) => matches(search, r.order.order_number, r.order.customer_name, r.order.customer_phone, r.details) && (!reason || r.reason === reason));
  const paged = usePaged(found, 20, `${filter}|${search}|${reason}`);
  const current = rows.find((r) => r.id === openId) ?? null;
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'returns'] });

  return (
    <div>
      <PageHeader title="Returns" description="Approve or decline, follow the parcel back, decide restock or write-off, then refund or send a replacement." />
      <div className="flex flex-wrap gap-1 mb-4">
        {FILTERS.map((f) => (
          <button
            key={f || 'all'}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 text-[13px] border ${filter === f ? 'bg-tk-ink text-white border-tk-ink' : 'bg-white border-[#C4C1B9] text-[#454545] hover:border-tk-ink'}`}
          >
            {f ? STATUS[f] : 'All'}
          </button>
        ))}
      </div>
      <ListTools search={search} onSearch={setSearch} placeholder="Search order, customer or phone" filters={[{ label: 'Reason', value: reason, onChange: setReason, options: [['', 'Any reason'], ...RETURN_REASONS.map((r) => [r.value, r.label] as const)] }]} />
      <div className="bg-white border border-[#E2E0DB] divide-y divide-[#E9E7E2]">
        {isLoading && <p className="px-3 py-6 text-[14px] text-[#4A4A4A]">Loading…</p>}
        {!isLoading && found.length === 0 && <p className="px-3 py-6 text-[14px] text-[#4A4A4A]">Nothing here.</p>}
        {paged.rows.length > 0 && (
          <ListHead className="!px-3">
            <span className="flex-1">Order and customer</span>
            <span className="w-[170px]">Reason</span>
            <span className="w-[150px]">Asked on</span>
            <span className="w-[150px] text-right">Status</span>
          </ListHead>
        )}
        {paged.rows.map((r) => (
          <button key={r.id} type="button" onClick={() => setOpenId(r.id)} className="w-full text-left flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-1 px-3 py-3 hover:bg-[#FAF8F4] text-[14px]">
            <div className="min-w-0 flex-1 basis-full sm:basis-auto">
              <p className="font-medium text-tk-ink">{r.order.order_number} · {r.order.customer_name}</p>
              {r.details && <p className="text-[12.5px] text-[#4F4F4F] truncate">{r.details}</p>}
            </div>
            <span className="sm:w-[170px] text-[13px] text-[#2F2F2F]">{REASON[r.reason]}</span>
            <span className="sm:w-[150px] text-[13px] text-[#4A4A4A]">{formatOrderDateTime(r.created_at)}</span>
            <span className="sm:w-[150px] sm:text-right">
              <span className="text-[12.5px] px-2 py-0.5 border border-[#D3D0C8] bg-[#F4F3EE] font-medium">{STATUS[r.status]}</span>
            </span>
          </button>
        ))}
      </div>
      <Pager page={paged.page} pageCount={paged.pageCount} onPage={paged.setPage} from={paged.from} to={paged.to} total={paged.total} noun="returns" />
      {current && <ReturnModal r={current} onClose={() => setOpenId(null)} onChanged={refresh} />}
    </div>
  );
}

function ReturnModal({ r, onClose, onChanged }: { r: ReturnRow; onClose: () => void; onChanged: () => Promise<unknown> }) {
  const [media, setMedia] = useState<Record<string, string>>({});
  const [note, setNote] = useState(r.customer_note ?? '');
  const [method, setMethod] = useState('POST');
  const [courier, setCourier] = useState(r.return_courier ?? '');
  const [tracking, setTracking] = useState(r.return_tracking ?? '');
  const [refundAmount, setRefundAmount] = useState('');
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const o = r.order;
  const returned = r.items.map((it) => ({ ...it, item: o.order_items.find((x) => x.id === it.order_item_id) }));
  const value = returned.reduce((s, x) => s + (x.item ? Number(x.item.unit_price) * x.qty : 0), 0);

  useEffect(() => {
    signedUrls('returns', r.media).then(setMedia).catch(() => setMedia({}));
    setRefundAmount(String(Math.min(value, Number(o.total) - Number(o.amount_refunded))));
  }, [r.media, value, o.total, o.amount_refunded]);

  const act = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await fn();
      await onChanged();
      toast.success(done);
    } catch (err) {
      toast.error(toFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onOpenChange={(open) => !open && !busy && onClose()} title={`Return · ${o.order_number}`} description={`${REASON[r.reason]} · ${STATUS[r.status]}`} wide>
      <div className="space-y-5 text-[14px]">
        <div>
          <p className="text-[12px] text-[#454545] mb-1 font-medium">Items</p>
          <ul className="space-y-1">
            {returned.map((x) => (
              <li key={x.order_item_id}>{x.qty} × {x.item?.product_name} · {x.item?.variant_label}</li>
            ))}
          </ul>
          <p className="text-[13px] text-[#4A4A4A] mt-1">
            Worth {formatINR(value)} · <Link to={`/admin/orders/${o.id}`} className="underline">open order</Link> · {o.customer_phone}
          </p>
        </div>
        {r.details && <p className="text-[#444444] whitespace-pre-line">{r.details}</p>}
        {r.media.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {r.media.map((p) => (
              <a key={p} href={media[p]} target="_blank" rel="noreferrer" className="w-24 h-24 bg-[#F4F3EE] border border-[#E2E0DB] overflow-hidden block">
                {media[p] && <MediaPreview url={media[p]} />}
              </a>
            ))}
          </div>
        )}

        {r.status === 'REQUESTED' && (
          <div className="space-y-3 border-t border-[#E2E0DB] pt-4">
            <FieldShell label="Message to the customer" htmlFor="rt-note" help="Required when declining.">
              <TextArea id="rt-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Sorry about this — please post it back and we'll replace it." />
            </FieldShell>
            <FieldShell label="How it comes back" htmlFor="rt-method">
              <select id="rt-method" value={method} onChange={(e) => setMethod(e.target.value)} className="w-full sm:max-w-[320px] border border-[#C4C1B9] px-2 py-2 text-[14px] bg-white">
                <option value="POST">Customer posts it back (e.g. India Post)</option>
                <option value="PICKUP">Courier pickup</option>
                <option value="NOT_NEEDED">No need to send it back (write it off)</option>
              </select>
            </FieldShell>
            <div className="flex gap-2">
              <Button busy={busy} onClick={() => act(() => rpc('review_return', { p_return: r.id, p_approve: true, p_note: note, p_method: method }), 'Return approved.')}>Approve</Button>
              <Button variant="secondary" disabled={busy} onClick={() => act(() => rpc('review_return', { p_return: r.id, p_approve: false, p_note: note, p_method: null }), 'Return declined.')}>Decline</Button>
            </div>
          </div>
        )}

        {['APPROVED', 'PICKUP_SCHEDULED', 'IN_TRANSIT'].includes(r.status) && (
          <div className="space-y-3 border-t border-[#E2E0DB] pt-4">
            <p className="text-[13px] text-[#454545]">{r.return_method === 'PICKUP' ? 'Arrange the courier pickup, then add its tracking number.' : 'Waiting for the customer to post it back.'}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <FieldShell label="Courier" htmlFor="rt-courier"><TextInput id="rt-courier" value={courier} onChange={(e) => setCourier(e.target.value)} placeholder="e.g. India Post" /></FieldShell>
              <FieldShell label="Tracking number" htmlFor="rt-tracking"><TextInput id="rt-tracking" value={tracking} onChange={(e) => setTracking(e.target.value)} /></FieldShell>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" disabled={busy} onClick={() => act(() => rpc('update_return', { p_return: r.id, p_status: 'IN_TRANSIT', p_courier: courier, p_tracking: tracking }), 'Saved.')}>Save as coming back</Button>
              <Button busy={busy} onClick={() => act(() => rpc('receive_return', { p_return: r.id, p_decision: 'RESTOCK' }), 'Received and restocked.')}>Received · restock</Button>
              <Button variant="danger" disabled={busy} onClick={() => act(() => rpc('receive_return', { p_return: r.id, p_decision: 'WRITE_OFF' }), 'Received and written off.')}>Received · write off (damaged)</Button>
            </div>
            <p className="text-[12px] text-[#4F4F4F]">A leaked or opened bottle should always be written off.</p>
          </div>
        )}

        {r.status === 'RECEIVED' && (
          <div className="space-y-4 border-t border-[#E2E0DB] pt-4">
            <p className="text-[13px] text-[#454545]">Stock decision: {r.stock_decision === 'RESTOCK' ? 'put back on sale' : 'written off'}. Now resolve it.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <FieldShell label="Refund amount (₹)" htmlFor="rt-amount" help={`Paid ${formatINR(Number(o.total) - Number(o.amount_refunded))}.`}>
                <TextInput id="rt-amount" inputMode="decimal" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} />
              </FieldShell>
              {o.payment_method === 'COD' && (
                <FieldShell label="UPI / bank reference" htmlFor="rt-ref">
                  <TextInput id="rt-ref" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="e.g. UPI 412345678901" />
                </FieldShell>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {o.payment_method === 'COD' ? (
                <Button busy={busy} onClick={() => act(() => rpc('refund_return_manually', { p_return: r.id, p_amount: Number(refundAmount), p_reference: reference, p_note: null }), 'Refund recorded.')}>
                  Record refund (UPI / bank)
                </Button>
              ) : (
                <Button
                  busy={busy}
                  onClick={() =>
                    act(async () => {
                      await invokeFunction('razorpay-refund', { action: 'refund', order_id: o.id, amount: Number(refundAmount) });
                      await rpc('mark_return_refunded', { p_return: r.id });
                    }, 'Refund started through Razorpay.')
                  }
                >
                  Refund via Razorpay
                </Button>
              )}
              <Button variant="secondary" disabled={busy} onClick={() => act(() => rpc('create_replacement_order', { p_return: r.id }), 'Replacement order created and packed.')}>
                Send a replacement (₹0 order)
              </Button>
            </div>
          </div>
        )}

        {['REFUNDED', 'REPLACED', 'REJECTED'].includes(r.status) && (
          <p className="border-t border-[#E2E0DB] pt-4 text-[13.5px]">
            {r.status === 'REFUNDED' && `Refunded ${formatINR(Number(r.refund_amount ?? 0))}.`}
            {r.status === 'REPLACED' && r.replacement_order_id && (
              <Link to={`/admin/orders/${r.replacement_order_id}`} className="underline">Open the replacement order</Link>
            )}
            {r.status === 'REJECTED' && `Declined: ${r.customer_note ?? ''}`}
          </p>
        )}
      </div>
    </Modal>
  );
}
