import React, { useState } from 'react';
import { Link } from 'react-router';
import { supabase } from '../../lib/supabase';
import { useShopWords } from '../../cms/shopWords';
import { useSEO } from '../../lib/seo';
import { toFriendlyError } from '../../lib/errors';
import { formatINR } from '../../lib/money';
import { ORDER_STATUS_LABEL, ORDER_STEPS, paymentLabel } from '../../lib/orders';
import { paths } from '../../app/paths';
import { formatOrderDate } from './useOrders';
import ListingHeader from '../ListingHeader.jsx';

const STEP_TIME = { PENDING: 'created_at', PACKED: 'packed_at', SHIPPED: 'shipped_at', OUT_FOR_DELIVERY: 'out_for_delivery_at', DELIVERED: 'delivered_at' };
const inputClass =
  'w-full px-3 py-2.5 border border-tk-gold-line/60 dark:border-tk-gold/90 rounded-[2px] bg-white dark:bg-transparent text-[13px] outline-none focus:border-tk-accent dark:focus:border-white';
const labelClass = 'block text-[12px] uppercase tracking-wider text-[#5F5F5F] dark:text-white/60 mb-1';

/** /track-order/ — order number + the email used to order shows the order's progress, no sign-in needed. */
export default function TrackOrderPage() {
  const words = useShopWords();
  useSEO({ title: words.track_title, description: words.track_text });
  const [number, setNumber] = useState(() => new URLSearchParams(window.location.search).get('order') ?? ''); // order emails link here with it
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setOrder(null);
    if (!number.trim() || !email.trim()) return setError('Enter your order number and email.');
    setBusy(true);
    const { data, error: err } = await supabase.rpc('track_order', { p_order_number: number.trim().replace(/^#\s*/, ''), p_email: email.trim() });
    setBusy(false);
    if (err) return setError(toFriendlyError(err));
    if (!data) return setError(words.track_not_found);
    setOrder(data);
  };

  const stopped = order && (order.status === 'CANCELLED' || order.status === 'RTO');
  const reached = order ? ORDER_STEPS.indexOf(order.status) : -1;

  return (
    <div className="w-full min-h-[70vh] bg-white dark:bg-tk-night text-tk-ink dark:text-white">
      <ListingHeader eyebrow={words.track_eyebrow} title={words.track_title} description={words.track_text} />
      <section className="max-w-3xl mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-10">
        <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-4 items-end" noValidate>
          <div>
            <label htmlFor="track-number" className={labelClass}>Order number</label>
            <input id="track-number" value={number} onChange={(e) => setNumber(e.target.value)} autoComplete="off" className={inputClass} />
          </div>
          <div>
            <label htmlFor="track-email" className={labelClass}>Email</label>
            <input id="track-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={inputClass} />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="h-[42px] px-8 bg-tk-ink hover:bg-tk-accent text-white dark:bg-tk-gold dark:text-tk-night text-[12px] uppercase tracking-[0.16em] font-semibold rounded-[2px] disabled:opacity-60 cursor-pointer"
          >
            {busy ? 'Checking…' : words.track_button}
          </button>
        </form>
        {error && <p role="alert" className="text-[13px] text-rose-600 dark:text-rose-400 -mt-4">{error}</p>}

        {order && (
          <div className="space-y-8">
            <div>
              <span className="text-[12px] uppercase tracking-[0.24em] text-[#666666] block mb-1 font-medium">Order {order.order_number}</span>
              <h2 className="text-[22px] sm:text-[28px] font-normal tracking-[-0.01em]">{ORDER_STATUS_LABEL[order.status] ?? order.status}</h2>
              <p className="text-[12.5px] text-[#5F5F5F] dark:text-[#999999] mt-0.5">
                Placed on {formatOrderDate(order.created_at)} · {paymentLabel(order)}
              </p>
            </div>

            {stopped ? (
              <p className="px-4 py-3 text-[12.5px] border border-tk-gold-line/60 dark:border-tk-gold/50 text-[#666666] dark:text-[#AAAAAA]">
                {order.status === 'CANCELLED' ? `This order was cancelled on ${formatOrderDate(order.cancelled_at)}.` : 'This parcel came back to us. We will be in touch.'}
              </p>
            ) : (
              <ol className="grid grid-cols-5 gap-1 text-[12px] uppercase tracking-[0.08em]" aria-label="Order progress">
                {ORDER_STEPS.map((s, i) => {
                  const done = i <= reached;
                  const at = order[STEP_TIME[s]];
                  return (
                    <li key={s} className="space-y-1.5" aria-current={i === reached ? 'step' : undefined}>
                      <span className={`block h-[3px] ${done ? 'bg-tk-ink dark:bg-tk-accent-night' : 'bg-[#EEEEEE] dark:bg-white/10'}`} />
                      <span className={done ? 'text-tk-ink dark:text-white font-medium' : 'text-[#707070]'}>{ORDER_STATUS_LABEL[s]}</span>
                      {done && at && <span className="block normal-case tracking-normal text-[12px] text-[#666666]">{formatOrderDate(at)}</span>}
                    </li>
                  );
                })}
              </ol>
            )}

            {order.tracking_number && (
              <p className="text-[12.5px]">
                {order.courier_name || 'Courier'} tracking: <span className="font-mono">{order.tracking_number}</span>
                {order.tracking_url && (
                  <a href={order.tracking_url} target="_blank" rel="noreferrer" className="ml-2 underline underline-offset-4 text-tk-accent-ink dark:text-tk-accent-night">
                    Track parcel
                  </a>
                )}
              </p>
            )}

            {order.items?.length > 0 && (
              <ul className="divide-y divide-tk-gold-line/50 dark:divide-tk-gold/40 border-y border-tk-gold-line/60 dark:border-tk-gold/50 text-[12.5px]">
                {order.items.map((i, idx) => (
                  <li key={idx} className="flex justify-between gap-4 py-3">
                    <span className="uppercase tracking-wide">{i.name}</span>
                    <span className="text-[#666666] dark:text-[#AAAAAA] shrink-0">
                      {i.size ? `${i.size} · ` : ''}Qty {i.qty}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 text-[12.5px]">
              <span>
                Total <b className="tabular-nums">{formatINR(Number(order.total))}</b>
              </span>
              <Link to={paths.account} className="underline underline-offset-4 hover:text-tk-accent dark:hover:text-tk-accent-night">
                Sign in for invoices, returns and full details
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
