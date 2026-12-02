import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { suggestSamples, useSamplePool } from './useQuote';
import { SURPRISE, emptySlots, fillSlots, searchPool } from './samplePicks';
import { useSetting } from '../../lib/bootstrap';
import { PLACEHOLDER_IMAGE } from '../catalog/adapter';
import FullImage from '../../components/FullImage.jsx';
import { CheckIcon, CloseIcon, GiftIcon, LockIcon, SearchIcon, SparkleIcon } from './BagIcons.jsx';

/**
 * The free-sample panel in the bag and at checkout: the shop's signature perk, so it is the boldest thing in the bag.
 * Each slot starts with a suggestion chosen like "Surprise me" (weighted by stock, away from what's in the bag); the
 * customer can swap it for any scent switched on as a sample, or for "Surprise me" (we choose when packing). Slots come
 * from the server's entitlement; a progress bar shows how much more perfume unlocks the next one.
 */
const NONE = [];

export default function SamplePicker({ samples: s, picks = [], onChange, avoid = [] }) {
  const heading = useSetting('samples.bag_heading', 'Your free samples');
  const helper = useSetting('samples.bag_text', '');
  const [slot, setSlot] = useState(null);
  const [term, setTerm] = useState('');
  const { data: pool = NONE } = useSamplePool(!!s?.enabled);
  const entitlement = s?.enabled ? s.entitlement || 0 : 0;
  const shown = useMemo(() => searchPool(pool, term), [pool, term]);

  // Fill empty slots with real suggestions, once for each new set of empty slots.
  const asked = useRef('');
  const latest = useRef(picks);
  latest.current = picks;
  const avoidKey = avoid.join(',');
  const picksKey = JSON.stringify(picks);
  useEffect(() => {
    const current = JSON.parse(picksKey);
    const waiting = emptySlots(current, entitlement);
    if (!onChange || waiting.length === 0) return;
    const productOf = new Map(pool.map((p) => [p.variant_id, p.product_id]));
    const avoidIds = [...new Set([...(avoidKey ? avoidKey.split(',') : []), ...current.map((id) => productOf.get(id)).filter(Boolean)])];
    const key = JSON.stringify([entitlement, picksKey, avoidIds]);
    if (asked.current === key) return;
    asked.current = key;
    suggestSamples(waiting.length, avoidIds)
      .catch(() => [])
      .then((ids) => {
        // Only if nothing changed while we asked; otherwise this effect runs again for the new slots.
        if (JSON.stringify(latest.current) === picksKey) onChange(fillSlots(current, entitlement, ids));
      });
  }, [picksKey, entitlement, avoidKey, pool, onChange]);

  if (!s?.enabled) return null;

  const size = s.sample_size_ml || 5;
  const per = Number(s.ml_per_sample) || 50;
  const toNext = s.next_threshold_ml != null ? Math.max(0, Math.ceil(Number(s.next_threshold_ml))) : null;
  const progress = toNext != null ? Math.max(6, Math.min(100, ((per - toNext) / per) * 100)) : 100;
  const atMax = s.max_per_order > 0 && entitlement >= s.max_per_order;
  const scentOf = (id) => pool.find((p) => p.variant_id === id);
  const choose = (index, variantId) => {
    const next = Array.from({ length: entitlement }, (_, i) => picks[i] ?? SURPRISE);
    next[index] = variantId ?? SURPRISE;
    onChange(next);
    setSlot(null);
    setTerm('');
  };
  const close = () => {
    setSlot(null);
    setTerm('');
  };

  return (
    <>
    <section
      aria-label={heading}
      className="relative overflow-hidden rounded-[3px] border border-tk-gold-line dark:border-tk-gold bg-tk-ink dark:bg-[#15110A] text-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.18)]"
    >
      {/* A soft gold light in the corner: this panel is the shop's signature perk */}
      <div aria-hidden className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-tk-gold/25 blur-3xl" />

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="shrink-0 w-9 h-9 rounded-full bg-tk-gold text-tk-night flex items-center justify-center">
            <GiftIcon size={18} />
          </span>
          <h3 className="text-[15px] font-semibold tracking-[0.01em] leading-tight">{heading}</h3>
        </div>
        <span className="shrink-0 px-2.5 py-1 rounded-[2px] bg-tk-gold text-tk-night text-[11.5px] font-bold tracking-[0.08em] uppercase">
          {entitlement > 0 ? `${entitlement} × ${size} ml free` : 'Free gift'}
        </span>
      </div>

      <p className="relative mt-2.5 text-[12.5px] leading-relaxed text-white/75">
        {helper || `Every ${per} ml of perfume earns a free ${size} ml sample. Pick your scents or let us surprise you.`}
      </p>

      {/* How far to the next free sample */}
      {!atMax && toNext != null && (
        <div className="relative mt-3.5">
          <div className="flex items-baseline justify-between gap-2 text-[12px]">
            <span className="text-white/90">
              Add <strong className="text-tk-gold font-semibold">{toNext} ml</strong> more to unlock {entitlement === 0 ? 'your first' : 'another'} free sample
            </span>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-white/15 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={per} aria-valuenow={per - toNext} aria-label="Progress to the next free sample">
            <div className="h-full rounded-full bg-tk-gold transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}
      {atMax && entitlement > 0 && (
        <p className="relative mt-3 text-[12px] text-tk-gold flex items-center gap-1.5">
          <CheckIcon size={14} /> You’ve unlocked the most free samples for one order.
        </p>
      )}

      {/* The samples: one row each */}
      {(entitlement > 0 || (!atMax && toNext != null)) && (
        <ul className="relative mt-4 space-y-2">
          {Array.from({ length: entitlement }, (_, i) => {
            const id = picks[i] ?? null;
            const scent = id && id !== SURPRISE ? scentOf(id) : null;
            const surprise = id === SURPRISE;
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => setSlot(i)}
                  className="group w-full flex items-center gap-3 p-2 pr-3 rounded-[2px] bg-white/[0.06] border border-white/15 hover:border-tk-gold text-left transition-colors cursor-pointer"
                >
                  <span className="relative shrink-0 w-11 h-14 overflow-hidden rounded-[2px] bg-white/10 flex items-center justify-center text-tk-gold">
                    {scent ? <FullImage src={scent.image || PLACEHOLDER_IMAGE} alt="" /> : <SparkleIcon size={20} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold truncate">
                      {scent ? scent.name : surprise ? 'Surprise me' : 'Choosing for you…'}
                    </span>
                    <span className="block text-[11.5px] text-tk-gold tracking-wide mt-0.5">
                      Free {size} ml sample {entitlement > 1 ? `· ${i + 1} of ${entitlement}` : ''}
                    </span>
                  </span>
                  <span className="shrink-0 px-2.5 py-1 rounded-[2px] border border-tk-gold/70 text-tk-gold text-[11.5px] font-semibold tracking-wide group-hover:bg-tk-gold group-hover:text-tk-night transition-colors">
                    Change
                  </span>
                </button>
              </li>
            );
          })}
          {!atMax && toNext != null && (
            <li className="flex items-center gap-3 p-2 pr-3 rounded-[2px] border border-dashed border-tk-gold/50 text-white/70">
              <span className="shrink-0 w-11 h-14 rounded-[2px] bg-white/[0.04] flex items-center justify-center text-tk-gold/80">
                <LockIcon size={18} />
              </span>
              <span className="min-w-0 text-[12.5px] leading-snug">
                <span className="block text-white/90 font-medium">{entitlement === 0 ? 'Your free sample' : `Sample ${entitlement + 1}`}</span>
                <span className="block text-[11.5px] mt-0.5">Unlocks with {toNext} ml more of perfume</span>
              </span>
            </li>
          )}
        </ul>
      )}

    </section>

      {/* Choosing a scent: outside the panel so it can cover the whole bag */}
      <AnimatePresence>
        {slot !== null && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.22 }}
            role="dialog"
            aria-modal="true"
            aria-label={`Choose free sample ${slot + 1}`}
            className="fixed inset-x-0 bottom-0 sm:absolute sm:inset-0 z-[60] bg-white dark:bg-[#0E0C10] text-tk-ink dark:text-white flex flex-col max-h-[88svh] sm:max-h-none border-t-2 border-tk-gold-line dark:border-tk-gold shadow-[0_-12px_40px_rgba(0,0,0,0.25)]"
          >
            <div className="flex items-start justify-between gap-3 p-4 border-b border-tk-gold-line/60 dark:border-tk-gold/40">
              <div>
                <p className="text-[15px] font-semibold">Choose free sample {entitlement > 1 ? `${slot + 1} of ${entitlement}` : ''}</p>
                <p className="text-[12px] text-tk-accent-ink dark:text-tk-gold mt-0.5">{size} ml, on us</p>
              </div>
              <button type="button" onClick={close} aria-label="Close" className="-mr-1 w-9 h-9 flex items-center justify-center hover:text-tk-accent-ink dark:hover:text-tk-gold cursor-pointer">
                <CloseIcon size={18} />
              </button>
            </div>
            <div className="px-4 pt-3">
              <label className="relative block">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-tk-accent-ink dark:text-tk-gold"><SearchIcon size={16} /></span>
                <input
                  type="search"
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder="Search scents"
                  aria-label="Search scents"
                  autoFocus
                  className="w-full pl-9 pr-3 py-2.5 border border-tk-gold-line dark:border-tk-gold/70 bg-white dark:bg-[#141318] text-[13px] text-tk-ink dark:text-white placeholder:text-[#777777] dark:placeholder:text-white/40 outline-none focus:shadow-[0_0_0_2px_rgb(var(--c-gold-line)/0.35)] rounded-[2px]"
                />
              </label>
            </div>
            <div data-lenis-prevent="true" className="flex-1 overflow-y-auto p-4 space-y-3">
              <button
                type="button"
                onClick={() => choose(slot, null)}
                className={`w-full flex items-center gap-3 p-3 rounded-[2px] text-left cursor-pointer bg-tk-ink dark:bg-[#15110A] text-white border ${picks[slot] === SURPRISE ? 'border-tk-gold shadow-[0_0_0_2px_rgb(var(--c-gold)/0.45)]' : 'border-tk-gold/50'}`}
              >
                <span className="shrink-0 w-11 h-11 rounded-full bg-tk-gold text-tk-night flex items-center justify-center"><SparkleIcon size={20} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-semibold">Surprise me</span>
                  <span className="block text-[12px] text-white/70">We’ll pick a scent you don’t already have.</span>
                </span>
                {picks[slot] === SURPRISE && <span className="text-tk-gold"><CheckIcon size={18} /></span>}
              </button>
              {pool.length === 0 && <p className="text-[12.5px] text-[#666666] dark:text-white/60 py-4 text-center">No scents to choose from right now. We’ll surprise you.</p>}
              {pool.length > 0 && shown.length === 0 && <p className="text-[12.5px] text-[#666666] dark:text-white/60 py-4 text-center">No scents match “{term}”.</p>}
              <ul className="grid grid-cols-2 gap-3">
                {shown.map((p) => {
                  const taken = !s.allow_duplicates && picks.some((x, j) => j !== slot && x === p.variant_id);
                  const selected = picks[slot] === p.variant_id;
                  return (
                    <li key={p.variant_id}>
                      <button
                        type="button"
                        disabled={taken}
                        onClick={() => choose(slot, p.variant_id)}
                        aria-pressed={selected}
                        className={`w-full text-left rounded-[2px] overflow-hidden border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-shadow ${selected ? 'border-tk-gold-line dark:border-tk-gold shadow-[0_0_0_2px_rgb(var(--c-gold-line)/0.5)] dark:shadow-[0_0_0_2px_rgb(var(--c-gold)/0.5)]' : 'border-tk-gold-line/60 dark:border-tk-gold/40 hover:border-tk-gold-line dark:hover:border-tk-gold'}`}
                      >
                        <span className="relative block w-full aspect-[4/5] overflow-hidden bg-[#F7F5F0] dark:bg-[#18171C]">
                          <FullImage src={p.image || PLACEHOLDER_IMAGE} alt="" />
                          {selected && (
                            <span className="absolute top-2 right-2 w-7 h-7 rounded-full bg-tk-gold text-tk-night flex items-center justify-center shadow"><CheckIcon size={16} /></span>
                          )}
                          <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded-[2px] bg-black/60 text-tk-gold text-[11px] font-semibold tracking-wide">FREE · {size} ml</span>
                        </span>
                        <span className="block p-2.5">
                          <span className="block text-[12.5px] font-semibold truncate">{p.name}</span>
                          <span className="block text-[11.5px] text-[#5C5C5C] dark:text-white/60 truncate">{taken ? 'Already one of your samples' : p.family || p.label}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
