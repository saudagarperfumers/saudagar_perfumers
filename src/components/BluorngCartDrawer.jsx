import React, { useEffect } from 'react';
import { useShopWords } from '../cms/shopWords';
import { motion, AnimatePresence } from 'framer-motion';
import { formatINR as formatPrice } from '../lib/money';
import { PLACEHOLDER_IMAGE } from '../storefront/catalog/adapter';
import { useQuote, trimSamples } from '../storefront/bag/useQuote';
import SamplePicker from '../storefront/bag/SamplePicker';
import { CouponRow } from '../storefront/bag/CouponSheet';
import { bagCount, isPackLine, lineKey, problemForLine, quoteLineFor } from '../storefront/bag/bagLines';
import PackLine from '../storefront/bag/PackLine';
import GiftPackCard from '../storefront/bag/GiftPackCard';
import { bagProductIds, looseProblems } from '../storefront/bag/bagView';
import { CheckIcon, CloseIcon, LockIcon, NoteIcon, TruckIcon } from '../storefront/bag/BagIcons';
import FullImage from './FullImage.jsx';
import ListingHeader from '../storefront/ListingHeader.jsx';

/** The bag: a drawer over any page, or the /shopping-cart/ page itself when `asPage` is set. */
export default function BluorngCartDrawer({
  asPage = false,
  isOpen,
  onClose,
  cart = [],
  samples = [],
  onSamplesChange,
  note = '',
  onNoteChange,
  couponCode = '',
  onCouponChange,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout
}) {
  const [isNoteOpen, setIsNoteOpen] = React.useState(!!note);
  const words = useShopWords();

  // Lock body scroll and pause Lenis smooth scroll while cart drawer is open
  useEffect(() => {
    if (!isOpen || asPage) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    if (window.__lenis) {
      window.__lenis.stop();
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      if (window.__lenis) {
        window.__lenis.start();
      }
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, asPage, onClose]);

  // Every price, total and sample count shown here comes from the server's quote.
  const { data: quote, isFetching, error: quoteError } = useQuote(cart, samples, couponCode, isOpen && cart.length > 0);
  const lineFor = (item) => quoteLineFor(quote, item);
  const problemFor = (item) => problemForLine(quote, item);
  const otherProblems = looseProblems(quote, cart);
  const avoidProducts = React.useMemo(() => bagProductIds(quote), [quote]);
  const threshold = quote?.free_shipping?.threshold ?? null;
  const remaining = quote?.free_shipping?.remaining ?? 0;
  const freeShippingProgress = threshold ? Math.min(100, ((threshold - remaining) / threshold) * 100) : 100;
  const hasProblems = (quote?.problems?.length ?? 0) > 0;
  const count = bagCount(cart);

  // Keep sample picks within what the bag has earned, and drop picks that ran out.
  useEffect(() => {
    if (!quote || !onSamplesChange) return;
    const rejected = new Set((quote.samples?.rejected ?? []).filter((r) => r.reason !== 'OVER_LIMIT').map((r) => r.variant_id));
    const cleaned = trimSamples(samples, quote.samples?.entitlement ?? 0).map((id) => (id && rejected.has(id) ? null : id));
    while (cleaned.length && cleaned[cleaned.length - 1] === null) cleaned.pop();
    if (JSON.stringify(cleaned) !== JSON.stringify(samples)) onSamplesChange(cleaned);
  }, [quote, samples, onSamplesChange]);

  const progress = (
    <>
          {cart.length > 0 && threshold && quote && (
            <div className="shrink-0 px-4 sm:px-5 py-3 bg-[#FBF7EC] dark:bg-[#15110A] border-b border-tk-gold-line/50 dark:border-tk-gold/30">
              <div className="flex items-center gap-3">
                <span
                  className={`w-9 h-9 shrink-0 flex items-center justify-center rounded-[2px] border ${
                    remaining > 0 ? 'border-tk-gold-line text-tk-accent-ink dark:border-tk-gold dark:text-tk-gold' : 'border-emerald-600 bg-emerald-600 text-white'
                  }`}
                >
                  {remaining > 0 ? <TruckIcon size={18} /> : <CheckIcon size={18} />}
                </span>
                <div className="flex-1 min-w-0">
                  {remaining > 0 ? (
                    <p className="text-[12.5px] text-tk-ink dark:text-white leading-snug">
                      Add <b className="font-bold text-tk-accent-ink dark:text-tk-gold">{formatPrice(remaining)}</b> more for <b className="font-semibold">free delivery</b>
                    </p>
                  ) : (
                    <p className="text-[12.5px] font-semibold text-emerald-700 dark:text-emerald-400">{words.bag_free_delivery_done}</p>
                  )}
                  <div className="mt-1.5 w-full h-1.5 bg-tk-gold/20 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${remaining > 0 ? 'bg-tk-gold' : 'bg-emerald-600'}`}
                      style={{ width: `${freeShippingProgress}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
    </>
  );

  const contents = (
    <>
          <div
            data-lenis-prevent={asPage ? undefined : 'true'}
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-5 touch-pan-y"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-16 space-y-3">
                <div className="w-16 h-16 rounded-full border border-tk-gold-line dark:border-tk-gold bg-[#FBF7EC] dark:bg-tk-gold/10 flex items-center justify-center text-tk-accent-ink dark:text-tk-gold">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <path d="M16 10a4 4 0 0 1-8 0" />
                  </svg>
                </div>
                <p className="text-[13px] font-bold tracking-wider uppercase text-tk-ink dark:text-white">
                  {words.bag_empty_title}
                </p>
                <p className="text-[12.5px] text-[#5F5F5F] dark:text-white/60 max-w-xs">
                  {words.bag_empty_text}
                </p>
                <button
                  onClick={onClose}
                  className="mt-3 h-11 px-6 bg-tk-ink dark:bg-tk-gold text-white dark:text-tk-night border border-tk-gold hover:bg-tk-gold hover:text-tk-night text-[12px] font-bold uppercase tracking-[0.1em] rounded-[2px] transition-colors cursor-pointer"
                >
                  {words.bag_empty_button}
                </button>
              </div>
            ) : (
              <>
              <ul className="divide-y divide-tk-gold-line/25 dark:divide-tk-gold/20 -mt-1">
              {cart.map((item, index) => {
                if (isPackLine(item)) {
                  return (
                    <li key={lineKey(item)} className="pt-4 first:pt-1">
                      <PackLine item={item} line={lineFor(item)} problem={problemFor(item)} onRemove={() => onRemoveItem(index)} />
                    </li>
                  );
                }
                const line = lineFor(item);
                const problem = problemFor(item);
                const itemImage = line?.image || item.image || PLACEHOLDER_IMAGE;
                const itemName = line?.name || item.name || 'Fragrance';
                const itemPrice = line?.unit_price ?? item.price ?? 0;
                const atMax = line ? item.quantity >= line.stock || item.quantity >= 99 : false;

                return (
                  <li key={lineKey(item)} className="flex gap-3.5 py-4 first:pt-1 min-w-0">
                    {/* Photo */}
                    <div className="relative w-[84px] aspect-[4/5] shrink-0 overflow-hidden rounded-[2px] border border-tk-gold-line/60 dark:border-tk-gold/40 bg-[#F7F7F6] dark:bg-[#18171C]">
                      <FullImage src={itemImage} alt={itemName} />
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-tk-ink dark:text-white leading-snug">
                            {itemName}
                          </h4>
                          <button
                            onClick={() => onRemoveItem(index)}
                            className="-mt-1.5 -mr-1.5 w-8 h-8 shrink-0 flex items-center justify-center text-[#6B6B6B] dark:text-white/60 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                            title="Remove item"
                            aria-label="Remove item"
                          >
                            <CloseIcon size={15} />
                          </button>
                        </div>

                        <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center h-6 px-2 text-[11.5px] font-semibold uppercase tracking-wider rounded-[2px] border border-tk-gold-line/70 dark:border-tk-gold/60 text-tk-accent-ink dark:text-tk-gold">
                            {line?.label || item.size}
                          </span>
                          {item.quantity > 1 && <span className="text-[12px] text-[#5F5F5F] dark:text-white/60 tabular-nums">{formatPrice(itemPrice)} each</span>}
                        </div>
                        {problem && (
                          <p role="alert" className="text-[12px] text-rose-600 dark:text-rose-400 mt-1.5 font-semibold">{problem.message}</p>
                        )}
                      </div>

                      {/* Quantity and line total */}
                      <div className="flex items-center justify-between mt-2.5">
                        <div className="flex items-center rounded-[2px] border border-tk-gold-line/70 dark:border-tk-gold/50 overflow-hidden">
                          <button
                            onClick={() => onUpdateQuantity(index, -1)}
                            className="w-8 h-8 flex items-center justify-center text-[15px] hover:bg-tk-gold/20 transition-colors cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            −
                          </button>
                          <span className="w-8 h-8 flex items-center justify-center text-[13px] font-bold tabular-nums text-tk-ink dark:text-white border-x border-tk-gold-line/40 dark:border-tk-gold/30">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => onUpdateQuantity(index, 1)}
                            disabled={atMax}
                            className="disabled:opacity-30 disabled:cursor-not-allowed w-8 h-8 flex items-center justify-center text-[15px] hover:bg-tk-gold/20 transition-colors cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>

                        <span className="font-bold text-[14px] tabular-nums text-tk-ink dark:text-white">
                          {formatPrice(itemPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
              </ul>
              {otherProblems.length > 0 && (
                <div role="alert" className="text-[12px] text-rose-700 dark:text-rose-300 font-semibold space-y-1 border border-rose-200 dark:border-rose-400/30 bg-rose-50 dark:bg-rose-950/30 p-3 rounded-[2px]">
                  {otherProblems.map((p, i) => <p key={i}>{p.message}</p>)}
                </div>
              )}

              {/* The free samples: what sets this shop apart, so they come straight after the bag */}
              {quote?.samples && <SamplePicker samples={quote.samples} picks={samples} onChange={onSamplesChange} avoid={avoidProducts} />}

              <GiftPackCard cart={cart} onNavigate={asPage ? undefined : onClose} />

              {/* A note for the shop */}
              <div className="rounded-[2px] border border-tk-gold-line/40 dark:border-tk-gold/30">
                <button
                  type="button"
                  onClick={() => setIsNoteOpen(!isNoteOpen)}
                  aria-expanded={isNoteOpen}
                  className="w-full h-11 px-3 flex items-center gap-2.5 text-left text-[12.5px] font-semibold text-tk-ink dark:text-white hover:bg-[#FBF7EC] dark:hover:bg-tk-gold/10 transition-colors cursor-pointer"
                >
                  <span className="text-tk-accent-ink dark:text-tk-gold"><NoteIcon size={16} /></span>
                  <span className="flex-1">{isNoteOpen ? 'Hide note' : words.bag_note_button}</span>
                  <span aria-hidden className="text-tk-accent-ink dark:text-tk-gold text-[15px] leading-none">{isNoteOpen ? '−' : '+'}</span>
                </button>
                {isNoteOpen && (
                  <div className="px-3 pb-3">
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={note}
                      onChange={(e) => onNoteChange && onNoteChange(e.target.value)}
                      placeholder="Anything we should know about your order (optional)"
                      aria-label="Note for us"
                      className="w-full p-2.5 bg-[#FFFDF8] dark:bg-white/[0.05] border border-tk-gold-line/60 dark:border-tk-gold/40 text-tk-ink dark:text-white placeholder:text-[#888888] dark:placeholder:text-white/40 text-[12.5px] rounded-[2px] outline-none focus:ring-1 focus:ring-tk-gold"
                    />
                  </div>
                )}
              </div>
              </>
            )}
          </div>
    </>
  );

  const summary = (
    <>
          {cart.length > 0 && (
            <div className="shrink-0 px-4 sm:px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] bg-white dark:bg-[#0E0C10] border-t-2 border-tk-gold-line dark:border-tk-gold text-tk-ink dark:text-white space-y-3 shadow-[0_-10px_24px_rgba(0,0,0,0.06)] dark:shadow-[0_-10px_24px_rgba(0,0,0,0.35)]">
              <CouponRow quote={quote} couponCode={couponCode} cart={cart} onApply={(c) => onCouponChange && onCouponChange(c)} onRemove={() => onCouponChange && onCouponChange('')} />

              {/* Totals (from the server) */}
              <div className={`space-y-1 text-[12.5px] transition-opacity ${isFetching ? 'opacity-60' : ''}`} aria-busy={isFetching}>
                {quoteError && <p className="text-[12px] text-rose-600">We couldn't update the prices. Check your connection.</p>}
                <div className="flex justify-between text-[#5F5F5F] dark:text-white/65">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{quote ? formatPrice(quote.subtotal) : '—'}</span>
                </div>

                {quote?.discount > 0 && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                    <span>Discount{quote.coupon?.ok ? ` (${quote.coupon.code})` : ''}</span>
                    <span className="tabular-nums">−{formatPrice(quote.discount)}</span>
                  </div>
                )}

                <div className="flex justify-between text-[#5F5F5F] dark:text-white/65">
                  <span>Delivery</span>
                  {quote ? (
                    quote.shipping === 0 ? <span className="font-semibold text-emerald-700 dark:text-emerald-400">FREE</span> : <span className="tabular-nums">{formatPrice(quote.shipping)}</span>
                  ) : (
                    <span>—</span>
                  )}
                </div>

                <div className="flex items-baseline justify-between pt-2 mt-1 border-t border-dashed border-tk-gold-line/50 dark:border-tk-gold/40">
                  <span className="text-[12.5px] font-bold uppercase tracking-[0.1em]">Total</span>
                  <span className="text-[19px] font-bold tabular-nums text-tk-ink dark:text-white">{quote ? formatPrice(quote.total) : '—'}</span>
                </div>
                {words.bag_small_print && <p className="text-[11.5px] text-[#5F5F5F] dark:text-white/50">{words.bag_small_print}</p>}
              </div>

              {/* Checkout */}
              <button
                onClick={() => {
                  if (!asPage) onClose();
                  onProceedToCheckout();
                }}
                disabled={!quote || hasProblems}
                className="disabled:opacity-50 disabled:cursor-not-allowed w-full h-[52px] bg-tk-ink hover:bg-tk-gold hover:text-tk-night dark:bg-tk-gold dark:hover:bg-white text-white dark:text-tk-night border border-tk-gold text-[13px] font-bold uppercase tracking-[0.08em] rounded-[2px] transition-colors duration-300 shadow-[0_8px_20px_rgba(174,143,45,0.25)] flex items-center justify-center gap-2.5 group cursor-pointer"
              >
                {!hasProblems && <LockIcon size={15} />}
                <span>{hasProblems ? 'Fix your bag to continue' : words.bag_checkout_button}</span>
                <span aria-hidden className="group-hover:translate-x-1 transition-transform">→</span>
              </button>
            </div>
          )}
    </>
  );

  if (asPage) {
    return (
      <div className="w-full min-h-[70vh] bg-white dark:bg-tk-night text-tk-ink dark:text-white">
        <ListingHeader title={words.bag_title} description={count === 0 ? null : `${count} item${count === 1 ? '' : 's'} in your bag`} />
        <div className={`max-w-[1200px] mx-auto px-4 sm:px-8 lg:px-12 py-10 sm:py-14 grid gap-10 items-start ${cart.length > 0 ? 'lg:grid-cols-[minmax(0,1fr)_400px]' : ''}`}>
          <div className="min-w-0 border border-tk-gold-line/50 dark:border-tk-gold/40 rounded-[2px] overflow-hidden">
            {progress}
            {contents}
          </div>
          {cart.length > 0 && <div className="lg:sticky lg:top-28 border border-tk-gold-line/50 dark:border-tk-gold/40 rounded-[2px] overflow-hidden">{summary}</div>}
        </div>
      </div>
    );
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-50 overflow-hidden"
        >
          {/* Backdrop Dim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={onClose}
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex sm:pl-10 pointer-events-none">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ ease: [0.16, 1, 0.3, 1], duration: 0.35 }}
              data-lenis-prevent="true"
              className="pointer-events-auto w-screen max-w-md h-full max-h-screen bg-[#FFFFFF] dark:bg-[#0E0C10] text-tk-ink dark:text-white flex flex-col shadow-2xl transition-colors duration-300 overflow-hidden sm:border-l sm:border-tk-gold-line dark:sm:border-tk-gold/60"
            >

          {/* ================= HEADER ================= */}
          <div className="shrink-0 px-4 sm:px-5 py-3.5 flex items-center justify-between border-b-2 border-tk-gold-line dark:border-tk-gold text-tk-ink dark:text-white">
            <div className="flex items-center gap-2.5">
              <h2 className="text-[15px] font-bold tracking-[0.06em] uppercase text-tk-ink dark:text-white">
                {words.bag_title}
              </h2>
              <span className="min-w-[24px] h-6 px-1.5 flex items-center justify-center text-[12.5px] font-bold tabular-nums rounded-[2px] bg-tk-gold text-tk-night" aria-label={`${count} item${count === 1 ? '' : 's'}`}>
                {count}
              </span>
            </div>

            <button
              onClick={onClose}
              className="w-10 h-10 flex items-center justify-center rounded-[2px] border border-tk-gold-line/60 dark:border-tk-gold/50 text-tk-ink dark:text-white hover:bg-tk-gold hover:text-tk-night hover:border-tk-gold transition-colors cursor-pointer"
              aria-label="Close cart"
            >
              <CloseIcon size={17} />
            </button>
          </div>

          {progress}

          {contents}

          {summary}

            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
