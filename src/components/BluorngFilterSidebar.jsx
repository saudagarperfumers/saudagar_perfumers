import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

// Sections shown as tap-able chips (short choices); everything else is a checkbox list.
const CHIP_SECTIONS = new Set(['offers', 'size', 'price', 'gender', 'season', 'time_of_day', 'concentration']);
// Open when the page loads; the rest open with one tap (and show how many are chosen while closed).
const OPEN_BY_DEFAULT = ['offers', 'categories', 'price', 'family'];
// Long lists start short, with a search box.
const SHORT_LIST = 8;

function Chevron({ open }) {
  return (
    <span
      className={`w-7 h-7 shrink-0 flex items-center justify-center rounded-[2px] border transition-colors ${
        open ? 'border-tk-gold-line dark:border-tk-gold text-tk-accent-ink dark:text-tk-gold' : 'border-tk-gold-line/50 dark:border-tk-gold/40 text-[#4A4A4A] dark:text-white/60 group-hover:border-tk-gold-line dark:group-hover:border-tk-gold'
      }`}
      aria-hidden
    >
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}>
        <polyline points="6 9 12 15 18 9" />
      </svg>
    </span>
  );
}

function Tick({ size = 12, width = 3.4 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function Check({ on }) {
  return (
    <span
      className={`mt-[1px] w-[18px] h-[18px] shrink-0 flex items-center justify-center border rounded-[2px] transition-colors ${
        on ? 'bg-tk-gold border-tk-gold-line dark:border-tk-gold text-tk-night' : 'bg-white dark:bg-transparent border-tk-gold-line dark:border-tk-gold/60 group-hover:border-tk-ink dark:group-hover:border-tk-gold'
      }`}
      aria-hidden
    >
      {on && <Tick />}
    </span>
  );
}

function CountTag({ n, on }) {
  return (
    <span
      className={`shrink-0 min-w-[26px] px-1.5 py-[1px] text-center text-[12px] font-medium tabular-nums rounded-[2px] ${
        on ? 'bg-tk-ink text-tk-gold dark:bg-tk-gold dark:text-tk-night' : 'bg-[#F6EFD9] text-[#6B5512] dark:bg-tk-gold/15 dark:text-tk-gold'
      }`}
    >
      {n}
    </span>
  );
}

function FilterIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="7" y1="12" x2="17" y2="12" />
      <line x1="10" y1="18" x2="14" y2="18" />
    </svg>
  );
}

/** A custom price range: either end may be left empty. */
function PriceRange({ min, max, span, onApply }) {
  const [lo, setLo] = useState(min ?? '');
  const [hi, setHi] = useState(max ?? '');
  useEffect(() => {
    setLo(min ?? '');
    setHi(max ?? '');
  }, [min, max]);
  const apply = () => onApply(lo === '' ? undefined : Number(lo), hi === '' ? undefined : Number(hi));
  const field = 'w-full h-10 pl-6 pr-2 border border-tk-gold-line dark:border-tk-gold/80 bg-[#FFFDF8] dark:bg-[#141318] text-[13.5px] text-tk-ink dark:text-white rounded-[2px] outline-none focus:border-tk-ink focus:ring-1 focus:ring-tk-gold dark:focus:border-tk-gold';
  return (
    <form
      className="mt-3 flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
    >
      <label className="relative flex-1">
        <span className="sr-only">Lowest price</span>
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[13px] text-tk-accent-ink dark:text-tk-gold">₹</span>
        <input inputMode="numeric" value={lo} onChange={(e) => setLo(e.target.value.replace(/\D/g, ''))} placeholder={span?.min ? String(Math.floor(span.min)) : 'Min'} className={field} />
      </label>
      <span className="text-tk-gold-line dark:text-tk-gold">–</span>
      <label className="relative flex-1">
        <span className="sr-only">Highest price</span>
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[13px] text-tk-accent-ink dark:text-tk-gold">₹</span>
        <input inputMode="numeric" value={hi} onChange={(e) => setHi(e.target.value.replace(/\D/g, ''))} placeholder={span?.max ? String(Math.ceil(span.max)) : 'Max'} className={field} />
      </label>
      <button type="submit" className="h-10 px-3.5 bg-tk-ink dark:bg-tk-gold text-tk-gold dark:text-tk-night border border-tk-gold-line dark:border-tk-gold text-[12.5px] font-semibold uppercase tracking-wider rounded-[2px] cursor-pointer hover:bg-tk-gold hover:text-tk-night transition-colors">
        Go
      </button>
    </form>
  );
}

function Section({ section, chosen, counts, onToggle, startOpen, extra }) {
  const [open, setOpen] = useState(startOpen);
  const [term, setTerm] = useState('');
  const [all, setAll] = useState(false);
  const hasCounts = !!counts;
  // Choices that match nothing right now are left out (unless already chosen), so the list stays readable.
  // "In stock only" has no count of its own and always shows.
  const usable = useMemo(
    () => section.options.filter((o) => chosen.includes(o.id) || !hasCounts || (counts[o.id] ?? 0) > 0 || (section.id === 'offers' && o.id === 'in-stock')),
    [section.options, section.id, chosen, hasCounts, counts],
  );
  const chips = CHIP_SECTIONS.has(section.id);
  const long = !chips && usable.length > SHORT_LIST;
  const q = term.trim().toLowerCase();
  const matched = q ? usable.filter((o) => o.label.toLowerCase().includes(q)) : usable;
  const shown = long && !all && !q ? [...matched.slice(0, SHORT_LIST), ...matched.slice(SHORT_LIST).filter((o) => chosen.includes(o.id))] : matched;
  if (!usable.length && !extra) return null;

  return (
    <div className="py-4">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="w-full flex items-center justify-between gap-3 text-left group cursor-pointer">
        <span className="min-w-0 flex items-start gap-2.5">
          <span aria-hidden className={`mt-[5px] w-[7px] h-[7px] shrink-0 rotate-45 transition-colors ${chosen.length > 0 || open ? 'bg-tk-gold' : 'bg-tk-gold/40'}`} />
          <span className="min-w-0">
            <span className="flex items-center gap-2">
              <span className="text-[12.5px] font-semibold tracking-[0.12em] uppercase text-[#1A1A1A] dark:text-white group-hover:text-tk-accent-ink dark:group-hover:text-tk-gold transition-colors">{section.title}</span>
              {chosen.length > 0 && <span className="min-w-[20px] h-[20px] px-1.5 flex items-center justify-center text-[11.5px] font-bold rounded-[2px] bg-tk-gold text-tk-night">{chosen.length}</span>}
            </span>
            {section.subtitle && <span className="block text-[12.5px] text-[#5F5F5F] dark:text-white/55 mt-0.5">{section.subtitle}</span>}
          </span>
        </span>
        <Chevron open={open} />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="pt-3.5">
              {long && (
                <label className="relative block mb-3">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-tk-accent-ink dark:text-tk-gold" aria-hidden>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="11" cy="11" r="7" />
                      <line x1="20" y1="20" x2="16.5" y2="16.5" />
                    </svg>
                  </span>
                  <input
                    type="search"
                    value={term}
                    onChange={(e) => setTerm(e.target.value)}
                    placeholder={`Search ${section.title.toLowerCase()}`}
                    aria-label={`Search ${section.title.toLowerCase()}`}
                    className="w-full h-10 pl-9 pr-3 border border-tk-gold-line dark:border-tk-gold/80 bg-[#FFFDF8] dark:bg-[#141318] text-[13px] text-tk-ink dark:text-white placeholder:text-[#7A7A7A] rounded-[2px] outline-none focus:ring-1 focus:ring-tk-gold"
                  />
                </label>
              )}

              {chips ? (
                <div className="flex flex-wrap gap-2">
                  {shown.map((o) => {
                    const on = chosen.includes(o.id);
                    const n = counts?.[o.id];
                    return (
                      <button
                        key={o.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => onToggle(section.id, o.id)}
                        className={`inline-flex items-center gap-1.5 h-9 px-3 text-[13px] border rounded-[2px] cursor-pointer transition-colors ${
                          on
                            ? 'bg-tk-ink dark:bg-tk-gold border-tk-gold text-white dark:text-tk-night font-semibold shadow-[0_2px_8px_rgba(174,143,45,0.25)]'
                            : 'bg-[#FFFDF8] dark:bg-white/[0.03] border-tk-gold-line/70 dark:border-tk-gold/50 text-[#2A2A2A] dark:text-white/85 hover:border-tk-gold-line hover:bg-[#F8F1DC] dark:hover:border-tk-gold dark:hover:bg-tk-gold/10'
                        }`}
                      >
                        {on && (
                          <span className="text-tk-gold dark:text-tk-night">
                            <Tick size={11} />
                          </span>
                        )}
                        {o.label}
                        {typeof n === 'number' && <span className={`text-[12px] tabular-nums ${on ? 'text-tk-gold dark:text-tk-night/75' : 'text-[#8A7426] dark:text-tk-gold/80'}`}>{n}</span>}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <ul className="space-y-0.5">
                  {shown.map((o) => {
                    const on = chosen.includes(o.id);
                    const n = counts?.[o.id];
                    return (
                      <li key={o.id}>
                        <label
                          className={`group flex items-start gap-3 py-2 pl-2.5 pr-1.5 cursor-pointer rounded-[2px] border-l-2 transition-colors ${
                            on ? 'border-tk-gold bg-[#FBF5E2] dark:bg-tk-gold/[0.12]' : 'border-transparent hover:bg-[#FBF8F0] dark:hover:bg-white/[0.04]'
                          }`}
                        >
                          <input type="checkbox" checked={on} onChange={() => onToggle(section.id, o.id)} className="sr-only" />
                          <Check on={on} />
                          <span className="flex-1 min-w-0">
                            <span className={`block text-[13.5px] leading-snug ${on ? 'text-tk-ink dark:text-white font-semibold' : 'text-[#2A2A2A] dark:text-white/85'}`}>{o.label}</span>
                            {o.badge && <span className="inline-block mt-1 text-[11.5px] uppercase tracking-[0.1em] font-semibold px-1.5 rounded-[2px] border border-tk-gold-line/60 dark:border-tk-gold/50 text-tk-accent-ink dark:text-tk-gold">{o.badge}</span>}
                            {o.desc && <span className="block mt-0.5 text-[12.5px] leading-snug text-[#5F5F5F] dark:text-white/55">{o.desc}</span>}
                          </span>
                          {typeof n === 'number' && <CountTag n={n} on={on} />}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}

              {q && matched.length === 0 && <p className="text-[12.5px] text-[#5F5F5F] py-1">Nothing matches “{term}”.</p>}
              {long && !q && matched.length > SHORT_LIST && (
                <button
                  type="button"
                  onClick={() => setAll(!all)}
                  className="mt-2.5 inline-flex items-center gap-1.5 h-8 px-3 text-[12.5px] font-semibold rounded-[2px] border border-tk-gold-line/70 dark:border-tk-gold/60 text-tk-accent-ink dark:text-tk-gold hover:bg-[#F8F1DC] dark:hover:bg-tk-gold/10 cursor-pointer"
                >
                  {all ? 'Show fewer' : `Show all ${matched.length}`}
                  <span aria-hidden>{all ? '−' : '+'}</span>
                </button>
              )}
              {extra}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The filter panel beside the products (and in the phone drawer). */
export default function BluorngFilterSidebar({
  sections = [],
  activeFilters = {},
  filterCounts = {},
  onToggleFilter,
  onClearFilters,
  onSetPriceRange,
  priceMin,
  priceMax,
  priceSpan,
  totalMatching = 0,
  isMobileDrawer = false,
  onCloseMobileDrawer,
}) {
  const priceCustom = priceMin !== undefined || priceMax !== undefined;
  const activeCount = Object.values(activeFilters).reduce((n, v) => n + (Array.isArray(v) ? v.length : 0), 0) + (priceCustom ? (activeFilters.price?.length ? 0 : 1) : 0);

  // Everything chosen, as removable tags at the top.
  const picked = [];
  sections.forEach((section) => {
    (activeFilters[section.id] || []).forEach((id) => {
      const opt = section.options.find((o) => o.id === id);
      picked.push({ key: `${section.id}:${id}`, label: opt?.label || id, remove: () => onToggleFilter?.(section.id, id) });
    });
  });
  if (priceCustom && onSetPriceRange && !activeFilters.price?.length) {
    const lo = priceMin !== undefined ? `₹${priceMin}` : 'Any';
    const hi = priceMax !== undefined ? `₹${priceMax}` : 'any';
    picked.push({ key: 'price:custom', label: `${lo} – ${hi}`, remove: () => onSetPriceRange(undefined, undefined) });
  }

  return (
    <div className={`flex flex-col ${isMobileDrawer ? 'h-full bg-white dark:bg-tk-night' : 'w-full'}`}>
      {/* The panel's title bar */}
      <div className={isMobileDrawer ? '' : 'pb-1'}>
        <div className={`relative overflow-hidden flex items-center justify-between gap-3 px-4 py-3.5 bg-tk-ink dark:bg-[#15110A] text-white border-tk-gold-line dark:border-tk-gold ${isMobileDrawer ? 'border-b' : 'border rounded-[2px]'}`}>
          <span aria-hidden className="absolute -top-10 -right-10 w-28 h-28 rounded-full bg-tk-gold/15 blur-2xl" />
          <div className="relative flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 shrink-0 flex items-center justify-center rounded-[2px] border border-tk-gold/70 text-tk-gold">
              <FilterIcon />
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-2">
                <span className="text-[15px] font-semibold tracking-[0.04em]">Filters</span>
                {activeCount > 0 && <span className="min-w-[22px] h-[22px] px-1.5 flex items-center justify-center text-[12.5px] font-bold rounded-[2px] bg-tk-gold text-tk-night">{activeCount}</span>}
              </span>
              <span className="block text-[12px] text-white/70 tabular-nums">
                {totalMatching} perfume{totalMatching === 1 ? '' : 's'}
              </span>
            </span>
          </div>
          <div className="relative flex items-center gap-2">
            {activeCount > 0 && (
              <button type="button" onClick={onClearFilters} className="h-8 px-2.5 text-[12px] font-semibold uppercase tracking-wider text-tk-gold border border-tk-gold/60 rounded-[2px] hover:bg-tk-gold hover:text-tk-night transition-colors cursor-pointer">
                Clear all
              </button>
            )}
            {isMobileDrawer && (
              <button type="button" onClick={onCloseMobileDrawer} aria-label="Close filters" className="w-9 h-9 flex items-center justify-center text-white hover:text-tk-gold rounded-[2px] cursor-pointer">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {isMobileDrawer && picked.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-3 px-5">
            {picked.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={p.remove}
                aria-label={`Remove ${p.label}`}
                className="inline-flex items-center gap-1.5 h-8 pl-2.5 pr-2 text-[12.5px] font-medium rounded-[2px] border border-tk-gold-line dark:border-tk-gold bg-[#F8F1DC] dark:bg-tk-gold/15 text-tk-ink dark:text-white hover:bg-tk-gold hover:text-tk-night transition-colors cursor-pointer"
              >
                {p.label}
                <span aria-hidden className="text-[14px] leading-none">×</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={`divide-y divide-tk-gold-line/30 dark:divide-tk-gold/25 ${isMobileDrawer ? 'flex-1 overflow-y-auto px-5' : ''}`} data-lenis-prevent={isMobileDrawer ? '' : undefined}>
        {sections.map((section) => (
          <Section
            key={section.id}
            section={section}
            chosen={activeFilters[section.id] || []}
            counts={filterCounts[section.id]}
            onToggle={onToggleFilter}
            startOpen={OPEN_BY_DEFAULT.includes(section.id) || (activeFilters[section.id] || []).length > 0}
            extra={section.id === 'price' && onSetPriceRange ? <PriceRange min={priceMin} max={priceMax} span={priceSpan} onApply={onSetPriceRange} /> : null}
          />
        ))}
      </div>

      {isMobileDrawer && (
        <div className="p-4 border-t border-tk-gold-line/60 dark:border-tk-gold/50 bg-white dark:bg-tk-night sticky bottom-0">
          <button
            type="button"
            onClick={onCloseMobileDrawer}
            className="w-full h-12 bg-tk-ink dark:bg-tk-gold text-white dark:text-tk-night border border-tk-gold text-[13px] font-semibold uppercase tracking-[0.12em] rounded-[2px] cursor-pointer hover:bg-tk-accent dark:hover:bg-tk-accent-night transition-colors"
          >
            Show {totalMatching} perfume{totalMatching === 1 ? '' : 's'}
          </button>
        </div>
      )}
    </div>
  );
}
