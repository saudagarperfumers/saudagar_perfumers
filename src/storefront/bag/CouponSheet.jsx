import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAvailableCoupons } from './useQuote';
import { formatINR } from '../../lib/money';
import { CheckIcon, CloseIcon, TicketIcon } from './BagIcons.jsx';

/**
 * "Apply coupon": type a code, or pick one of the offers available for this bag. The server decides whether a code
 * works; this only shows its answer. Shown as a ticket so offers are easy to spot.
 */
export function CouponRow({ quote, couponCode, onApply, onRemove, cart }) {
  const [open, setOpen] = useState(false);
  const coupon = quote?.coupon;
  // How many offers this bag can use right now (shown on the ticket).
  const { data: offers = [] } = useAvailableCoupons(cart, !couponCode && (cart?.length ?? 0) > 0);
  const usable = offers.filter((o) => o.ok);
  const best = usable.reduce((a, o) => (Number(o.discount) > Number(a?.discount ?? 0) ? o : a), null);

  return (
    <div className="text-[12.5px]">
      {couponCode ? (
        <div
          className={`flex items-center gap-3 px-3 py-2.5 rounded-[2px] border ${
            coupon?.ok
              ? 'border-emerald-600/60 bg-emerald-50 dark:bg-emerald-400/10 dark:border-emerald-400/50'
              : 'border-rose-300 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-400/40'
          }`}
        >
          <span className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${coupon?.ok ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#062814]' : 'bg-rose-500 text-white'}`}>
            {coupon?.ok ? <CheckIcon size={16} /> : <TicketIcon size={15} />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-bold tracking-[0.08em] uppercase text-tk-ink dark:text-white">{couponCode}</p>
            {coupon && (
              <p className={coupon.ok ? 'text-emerald-700 dark:text-emerald-300 font-medium' : 'text-rose-600 dark:text-rose-300'}>
                {coupon.ok && Number(coupon.discount) > 0 ? `Applied: you save ${formatINR(Number(coupon.discount))}` : coupon.message}
              </p>
            )}
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0 text-[12px]">
            <button type="button" onClick={() => setOpen(true)} className="text-tk-accent-ink dark:text-tk-gold font-semibold hover:underline underline-offset-2 cursor-pointer">Change</button>
            <button type="button" onClick={onRemove} className="text-[#5C5C5C] dark:text-white/60 hover:text-rose-600 hover:underline underline-offset-2 cursor-pointer">Remove</button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group relative w-full flex items-center gap-3 px-3 py-2.5 rounded-[2px] border border-dashed border-tk-gold-line dark:border-tk-gold bg-[#FBF5E6] dark:bg-tk-gold/10 text-left transition-colors hover:bg-[#F7EDD3] dark:hover:bg-tk-gold/15 cursor-pointer"
        >
          <span className="shrink-0 w-8 h-8 rounded-full bg-tk-gold text-tk-night flex items-center justify-center">
            <TicketIcon size={16} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-tk-ink dark:text-white">Apply a coupon</span>
            <span className="block text-[12px] text-tk-accent-ink dark:text-tk-gold">
              {best ? `${usable.length} offer${usable.length === 1 ? '' : 's'} for you · save up to ${formatINR(Number(best.discount))}` : 'Have a code? Add it here'}
            </span>
          </span>
          <span className="shrink-0 text-[12px] font-semibold text-tk-accent-ink dark:text-tk-gold group-hover:translate-x-0.5 transition-transform">
            {usable.length ? 'View offers →' : 'Add →'}
          </span>
        </button>
      )}
      <CouponSheet open={open} onClose={() => setOpen(false)} cart={cart} current={couponCode} onApply={(code) => { onApply(code); setOpen(false); }} />
    </div>
  );
}

const ends = (iso) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : `Ends ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
};

function CouponSheet({ open, onClose, cart, current, onApply }) {
  const [code, setCode] = useState('');
  const { data: offers = [], isLoading } = useAvailableCoupons(cart, open);
  const sorted = [...offers].sort((a, b) => Number(b.ok) - Number(a.ok) || Number(b.discount) - Number(a.discount));
  const submit = (e) => {
    e.preventDefault();
    const c = code.trim().toUpperCase().replace(/\s+/g, '');
    if (c) onApply(c);
    setCode('');
  };
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.22 }}
          role="dialog"
          aria-modal="true"
          aria-label="Apply a coupon"
          className="fixed inset-x-0 bottom-0 sm:inset-auto sm:right-0 sm:top-0 sm:bottom-0 sm:w-[28rem] z-[70] bg-white dark:bg-[#0E0C10] text-tk-ink dark:text-white flex flex-col max-h-[88svh] sm:max-h-none border-t-2 sm:border-t-0 sm:border-l-2 border-tk-gold-line dark:border-tk-gold shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3 p-4 border-b border-tk-gold-line/60 dark:border-tk-gold/40">
            <div>
              <p className="text-[15px] font-semibold">Coupons and offers</p>
              <p className="text-[12px] text-tk-accent-ink dark:text-tk-gold mt-0.5">Savings shown are for the bag you have now</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="-mr-1 w-9 h-9 flex items-center justify-center hover:text-tk-accent-ink dark:hover:text-tk-gold cursor-pointer">
              <CloseIcon size={18} />
            </button>
          </div>
          <form onSubmit={submit} className="flex gap-2 p-4">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter coupon code"
              aria-label="Coupon code"
              autoCapitalize="characters"
              className="flex-1 min-w-0 px-3 py-2.5 border border-tk-gold-line dark:border-tk-gold/70 bg-white dark:bg-[#141318] rounded-[2px] text-[13px] tracking-[0.08em] uppercase placeholder:normal-case placeholder:tracking-normal outline-none focus:shadow-[0_0_0_2px_rgb(var(--c-gold-line)/0.35)]"
            />
            <button type="submit" className="px-5 py-2.5 bg-tk-ink hover:bg-tk-accent border border-tk-gold-line dark:border-tk-gold dark:bg-tk-gold dark:text-tk-night text-white text-[12.5px] font-bold tracking-wide rounded-[2px] cursor-pointer">
              Apply
            </button>
          </form>
          <div data-lenis-prevent="true" className="flex-1 overflow-y-auto px-4 pb-6 space-y-3">
            {isLoading && <p className="text-[12.5px] text-[#5F5F5F] dark:text-white/60">Looking for offers…</p>}
            {!isLoading && offers.length === 0 && (
              <p className="text-[12.5px] text-[#5F5F5F] dark:text-white/60">No offers for this bag right now. Have a code? Type it above.</p>
            )}
            {sorted.map((o) => {
              const applied = current === o.code;
              const saving = Number(o.discount) > 0 ? formatINR(Number(o.discount)) : null;
              return (
                <div key={o.id} className={`relative flex rounded-[3px] overflow-hidden border ${o.ok ? 'border-tk-gold-line dark:border-tk-gold' : 'border-tk-gold-line/50 dark:border-tk-gold/30 opacity-70'}`}>
                  {/* Ticket stub: the saving, big */}
                  <div className={`relative shrink-0 w-[86px] flex flex-col items-center justify-center text-center px-2 py-3 ${o.ok ? 'bg-tk-gold text-tk-night' : 'bg-[#EDE8DE] text-[#555555] dark:bg-white/10 dark:text-white/60'}`}>
                    {saving ? (
                      <>
                        <span className="text-[11px] font-semibold tracking-[0.12em] uppercase">Save</span>
                        <span className="text-[17px] font-bold leading-tight">{saving}</span>
                      </>
                    ) : (
                      <TicketIcon size={22} />
                    )}
                    {/* the ticket's notches */}
                    <span aria-hidden className="absolute -right-2 -top-2 w-4 h-4 rounded-full bg-white dark:bg-[#0E0C10]" />
                    <span aria-hidden className="absolute -right-2 -bottom-2 w-4 h-4 rounded-full bg-white dark:bg-[#0E0C10]" />
                  </div>
                  <div className="flex-1 min-w-0 p-3 border-l border-dashed border-tk-gold-line dark:border-tk-gold/60">
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-block px-2 py-0.5 border border-dashed border-tk-gold-line dark:border-tk-gold/70 text-[12.5px] font-bold tracking-[0.1em] uppercase">{o.code}</span>
                      {o.kind !== 'general' && (
                        <span className="text-[11px] font-semibold text-tk-accent-ink dark:text-tk-gold text-right">{o.kind === 'welcome' ? 'Your welcome gift' : 'Your birthday gift'}</span>
                      )}
                    </div>
                    {o.description && <p className="text-[12.5px] text-[#444444] dark:text-white/75 mt-1.5 leading-snug">{o.description}</p>}
                    <div className="mt-2 flex items-end justify-between gap-2">
                      <p className={`text-[12px] ${o.ok ? 'text-emerald-700 dark:text-emerald-300 font-medium' : 'text-[#5F5F5F] dark:text-white/55'}`}>
                        {o.ok ? (saving ? `You save ${saving}` : 'Works on this bag') : o.message}
                        {ends(o.expires_at) && <span className="block text-[11.5px] text-[#666666] dark:text-white/50 font-normal">{ends(o.expires_at)}</span>}
                      </p>
                      <button
                        type="button"
                        disabled={!o.ok || applied}
                        onClick={() => onApply(o.code)}
                        className={`shrink-0 px-3.5 py-1.5 text-[12px] font-bold tracking-wide rounded-[2px] cursor-pointer disabled:cursor-not-allowed ${
                          applied
                            ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#062814]'
                            : 'bg-tk-ink text-white dark:bg-tk-gold dark:text-tk-night disabled:opacity-40'
                        }`}
                      >
                        {applied ? 'Applied' : 'Apply'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
