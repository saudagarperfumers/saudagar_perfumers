import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import ListingHeader from '../ListingHeader.jsx';
import PageNav from '../PageNav.jsx';
import { useBlock } from '../../cms/useSite';
import { usePaged } from '../../lib/paging';
import { formatINR } from '../../lib/money';
import { PLACEHOLDER_IMAGE } from '../catalog/adapter';
import { useGiftPackOptions } from '../bag/useQuote';
import { newPackKey } from '../bag/bagLines';
import { canPick, fillPackText, packEstimate, packFacts } from './packMath';
import FullImage from '../../components/FullImage.jsx';
import { CheckIcon, CloseIcon, GiftIcon, SearchIcon } from '../bag/BagIcons';

const NO_WORDS = {};

// Admin words are plain sentences; the numbers come from the rules (packFacts). Older words may still hold
// {count}-style codes, which fillPackText turns into the numbers.
const DEFAULT_WORDS = {
  title: 'Premium Gift Pack',
  tagline: 'Your own selection of our perfumes, in one gift box.',
  intro: 'Pick your favourites. You can choose the same perfume more than once.',
  add_button: 'Add the pack to bag',
};

/**
 * The customer builds a gift pack: any perfumes sold in the base size, repeats allowed, until the pack is full.
 * Rules come from Admin → Gift pack; the price shown is checked again by the server in the bag.
 */
export default function GiftPackPage({ onAddToCart, onNavigateCollection }) {
  const block = useBlock('gift_pack') ?? NO_WORDS;
  const siteName = useBlock('brand')?.name || 'Saudagar Perfumers';
  // A pack flies into the bag as the plain 100 ml bottle (Admin → Product page).
  const packFlyImage = useBlock('product_page')?.set_fly_image || null;
  const { data: opts, isLoading, error } = useGiftPackOptions();
  const [picks, setPicks] = useState([]);
  const [term, setTerm] = useState('');

  const words = useMemo(() => {
    const merged = { ...DEFAULT_WORDS };
    for (const k of Object.keys(DEFAULT_WORDS)) if (block[k]) merged[k] = block[k];
    return opts ? Object.fromEntries(Object.entries(merged).map(([k, v]) => [k, fillPackText(v, opts)])) : merged;
  }, [block, opts]);

  useEffect(() => {
    document.title = `${words.title || 'Gift pack'} | ${siteName}`;
  }, [words.title, siteName]);

  const perfumes = useMemo(() => {
    const all = opts?.perfumes ?? [];
    const q = term.trim().toLowerCase();
    return q ? all.filter((p) => p.name.toLowerCase().includes(q)) : all;
  }, [opts, term]);
  const paged = usePaged(perfumes, 24, term);
  const byId = useMemo(() => new Map((opts?.perfumes ?? []).map((p) => [p.product_id, p])), [opts]);
  const est = opts ? packEstimate(opts, picks) : { full: 0, price: 0, saved: 0 };
  const count = opts?.count ?? 5;
  const full = picks.length === count;

  const add = (id) => opts && canPick(opts, picks, id) && setPicks([...picks, id]);
  const removeAt = (i) => setPicks(picks.filter((_, j) => j !== i));
  const removeOne = (id) => {
    const i = picks.lastIndexOf(id);
    if (i >= 0) removeAt(i);
  };

  const addToBag = () => {
    if (!full) return;
    onAddToCart({
      packKey: newPackKey(),
      packPicks: picks,
      quantity: 1,
      name: words.title,
      image: block.image || byId.get(picks[0])?.image || null,
      flyImage: packFlyImage || block.image || null,
      price: est.price,
      productId: 'gift-pack',
      size: `${count} × ${Number(opts.size_ml)} ml`,
    });
    setPicks([]);
  };

  if (isLoading) {
    return (
      <div className="w-full min-h-screen bg-white dark:bg-tk-night text-tk-ink dark:text-white pt-32 px-4 sm:px-8 lg:px-12">
        <p className="text-[13px] text-[#666666] dark:text-white/60">Loading the gift pack…</p>
      </div>
    );
  }

  if (error || !opts?.enabled) {
    return (
      <div className="w-full min-h-screen bg-white dark:bg-tk-night text-tk-ink dark:text-white pb-28">
        <ListingHeader eyebrow="Gift pack" title={words.title} />
        <div className="px-4 sm:px-8 lg:px-12 py-12 space-y-4">
          <p className="text-[14px] text-[#555555] dark:text-white/70">
            {error ? 'We couldn’t load the gift pack. Check your connection and try again.' : 'The gift pack isn’t available right now. Please check back soon.'}
          </p>
          <button type="button" onClick={() => onNavigateCollection?.()} className="px-6 py-3 bg-tk-ink dark:bg-tk-gold text-white dark:text-tk-night text-[12px] uppercase tracking-[0.16em]">
            Shop perfumes
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-white dark:bg-tk-night text-tk-ink dark:text-white">
      <ListingHeader eyebrow="Gift pack" title={words.title} description={words.tagline} image={block.image || undefined} />

      <div className="px-4 sm:px-8 lg:px-12 py-8 sm:py-10 space-y-9">
        {/* What you get */}
        <div className="space-y-4">
          <ul className="flex flex-wrap gap-2" aria-label="What you get">
            {packFacts(opts).map((f) => (
              <li key={f} className="inline-flex items-center gap-2 h-9 px-3 rounded-[2px] border border-tk-gold-line dark:border-tk-gold/80 bg-[#FBF7EC] dark:bg-tk-gold/10 text-[12.5px] font-medium">
                <span className="text-tk-accent-ink dark:text-tk-gold">
                  <CheckIcon size={14} />
                </span>
                {f}
              </li>
            ))}
          </ul>
          {words.intro && <p className="text-[13.5px] text-[#555555] dark:text-white/70 max-w-2xl leading-relaxed">{words.intro}</p>}
        </div>

        {/* The pack: one slot per perfume */}
        <section aria-label="Your pack" className="relative overflow-hidden rounded-[2px] border border-tk-gold-line dark:border-tk-gold bg-tk-ink dark:bg-[#15110A] text-white p-4 sm:p-6">
          <span aria-hidden className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-tk-gold/15 blur-3xl" />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 shrink-0 flex items-center justify-center rounded-[2px] border border-tk-gold/70 text-tk-gold">
                <GiftIcon size={19} />
              </span>
              <div className="min-w-0">
                <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em]">Your pack</h2>
                <p className="text-[12.5px] text-white/70 tabular-nums">
                  <b className="text-tk-gold font-semibold">{picks.length}</b> of {count} chosen
                </p>
              </div>
            </div>
            {picks.length > 0 && (
              <button type="button" onClick={() => setPicks([])} className="h-8 px-3 text-[12px] font-semibold uppercase tracking-wider rounded-[2px] border border-tk-gold/60 text-tk-gold hover:bg-tk-gold hover:text-tk-night transition-colors cursor-pointer">
                Start again
              </button>
            )}
          </div>
          <div className="relative mt-3 h-1.5 w-full rounded-full bg-white/15 overflow-hidden" aria-hidden>
            <div className="h-full rounded-full bg-tk-gold transition-all duration-500" style={{ width: `${(picks.length / count) * 100}%` }} />
          </div>

          <ol className="relative mt-4 flex gap-2.5 overflow-x-auto snap-x pb-1 -mx-1 px-1 lg:grid lg:grid-cols-5 lg:overflow-visible lg:gap-3">
            {Array.from({ length: count }, (_, i) => {
              const p = byId.get(picks[i]);
              return (
                <li key={i} className="snap-start shrink-0 w-[118px] lg:w-auto min-w-0">
                  {p ? (
                    <div className="relative aspect-[4/5] overflow-hidden rounded-[2px] border border-tk-gold bg-[#18171C]">
                      <FullImage src={p.image || PLACEHOLDER_IMAGE} alt="" />
                      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                      <span className="absolute top-1.5 left-1.5 w-6 h-6 flex items-center justify-center text-[12px] font-bold rounded-[2px] bg-tk-gold text-tk-night">{i + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeAt(i)}
                        aria-label={`Remove ${p.name}`}
                        className="absolute top-1.5 right-1.5 w-7 h-7 flex items-center justify-center rounded-[2px] bg-black/55 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                      >
                        <CloseIcon size={13} />
                      </button>
                      <span className="absolute inset-x-0 bottom-0 p-2 text-[11.5px] font-semibold uppercase tracking-wide leading-tight line-clamp-2">{p.name}</span>
                    </div>
                  ) : (
                    <div className="aspect-[4/5] rounded-[2px] border border-dashed border-tk-gold/60 bg-white/[0.03] flex flex-col items-center justify-center gap-1.5 text-center px-2">
                      <span className="text-[22px] font-serif text-tk-gold leading-none">{i + 1}</span>
                      <span className="text-[11.5px] text-white/60 leading-tight">Choose a perfume</span>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        {/* Perfumes to choose from */}
        <section aria-label="Choose perfumes" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="text-[19px] sm:text-[22px] font-serif text-tk-ink dark:text-white leading-tight">Choose your perfumes</h2>
              <p className="mt-1 text-[12.5px] uppercase tracking-[0.14em] text-tk-accent-ink dark:text-tk-gold">{Number(opts.size_ml)} ml each</p>
            </div>
            <label className="relative w-full sm:w-72">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-tk-accent-ink dark:text-tk-gold">
                <SearchIcon size={15} />
              </span>
              <input
                type="search"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Search perfumes"
                aria-label="Search perfumes"
                className="w-full h-11 pl-9 pr-3 rounded-[2px] border border-tk-gold-line dark:border-tk-gold/70 bg-[#FFFDF8] dark:bg-[#141318] text-[13px] outline-none focus:ring-1 focus:ring-tk-gold"
              />
            </label>
          </div>
          {opts.perfumes.length === 0 && (
            <p className="text-[13px] text-[#555555] dark:text-white/70">No perfumes can go in a pack right now. Please check back soon.</p>
          )}
          {opts.perfumes.length > 0 && perfumes.length === 0 && <p className="text-[13px] text-[#555555] dark:text-white/70">No perfumes match “{term}”.</p>}
          <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-5">
            {paged.rows.map((p) => {
              const n = picks.filter((x) => x === p.product_id).length;
              const ok = canPick(opts, picks, p.product_id);
              const soldOut = p.max_picks <= n && !full;
              return (
                <li
                  key={p.product_id}
                  className={`group min-w-0 overflow-hidden flex flex-col rounded-[2px] border transition-colors ${
                    n ? 'border-tk-gold ring-1 ring-tk-gold bg-[#FFFCF3] dark:bg-tk-gold/[0.06]' : 'border-tk-gold-line/60 dark:border-tk-gold/45 hover:border-tk-gold-line dark:hover:border-tk-gold'
                  }`}
                >
                  <Link to={`/product/${p.slug}`} className="relative block w-full aspect-[4/5] overflow-hidden bg-[#F7F7F6] dark:bg-[#18171C]">
                    <FullImage src={p.image || PLACEHOLDER_IMAGE} alt={p.name} imgClassName="transition-transform duration-700 ease-out group-hover:scale-105" />
                    {n > 0 && (
                      <span className="absolute top-2 left-2 inline-flex items-center gap-1 h-7 px-2 rounded-[2px] bg-tk-gold text-tk-night text-[12px] font-bold shadow-sm">
                        <CheckIcon size={13} />
                        {n} in pack
                      </span>
                    )}
                  </Link>
                  <div className="p-3 flex-1 flex flex-col gap-1.5 min-w-0">
                    <p className="text-[12.5px] font-semibold uppercase tracking-wide leading-[1.35] min-h-[2.7em] line-clamp-2">{p.name}</p>
                    <p className="text-[12.5px] text-[#555555] dark:text-white/70 tabular-nums">
                      <b className="font-bold text-tk-ink dark:text-white">{formatINR(p.price)}</b> · {Number(opts.size_ml)} ml
                    </p>
                    <div className="mt-auto pt-1.5">
                      {n > 0 ? (
                        <div className="flex items-center h-10 rounded-[2px] border border-tk-gold-line dark:border-tk-gold overflow-hidden">
                          <button type="button" onClick={() => removeOne(p.product_id)} aria-label={`One less ${p.name}`} className="w-10 h-full text-[16px] hover:bg-tk-gold/20 cursor-pointer">
                            −
                          </button>
                          <span className="flex-1 text-center text-[13px] font-bold tabular-nums" aria-label={`${n} in your pack`}>{n}</span>
                          <button
                            type="button"
                            onClick={() => add(p.product_id)}
                            disabled={!ok}
                            aria-label={`Add another ${p.name}`}
                            className="w-10 h-full text-[16px] bg-tk-ink dark:bg-tk-gold text-white dark:text-tk-night disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => add(p.product_id)}
                          disabled={!ok}
                          className="w-full h-10 rounded-[2px] border border-tk-gold-line dark:border-tk-gold text-[12px] font-semibold uppercase tracking-[0.12em] text-tk-ink dark:text-white hover:bg-tk-ink hover:text-white dark:hover:bg-tk-gold dark:hover:text-tk-night transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent cursor-pointer"
                        >
                          {soldOut ? 'No more left' : '+ Add'}
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <PageNav page={paged.page} pageCount={paged.pageCount} label="Perfume pages" onPage={(pg) => paged.setPage(pg)} />
        </section>
      </div>

      {/* Summary bar: stays in view while choosing, and stops above the footer instead of covering it */}
      <div className="sticky bottom-[64px] lg:bottom-0 z-30 mt-10 bg-white/95 dark:bg-[#0E0C10]/95 backdrop-blur-md border-t-2 border-tk-gold-line dark:border-tk-gold px-4 sm:px-8 lg:px-12 py-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="hidden sm:flex w-10 h-10 shrink-0 items-center justify-center rounded-[2px] bg-tk-ink dark:bg-tk-gold text-tk-gold dark:text-tk-night">
              <GiftIcon size={18} />
            </span>
            <div className="min-w-0 text-[12.5px]">
              <p className="font-semibold tabular-nums">
                {picks.length} of {count} chosen
                {picks.length > 0 && (
                  <>
                    {' · '}
                    {est.saved > 0 && <span className="line-through text-[#5F5F5F] dark:text-white/50 mr-1.5">{formatINR(est.full)}</span>}
                    <span className="text-[15px] font-bold">{formatINR(est.price)}</span>
                    {est.saved > 0 && <span className="ml-2 inline-flex items-center h-6 px-1.5 rounded-[2px] bg-emerald-600 text-white text-[11.5px] font-bold align-middle">Save {formatINR(est.saved)}</span>}
                  </>
                )}
              </p>
              <p className="text-[12px] text-[#555555] dark:text-white/70 truncate">{packFacts(opts).slice(1).join(' · ')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={addToBag}
            disabled={!full}
            className="w-full sm:w-auto h-12 px-8 bg-tk-ink hover:bg-tk-gold hover:text-tk-night dark:bg-tk-gold dark:hover:bg-white text-white dark:text-tk-night border border-tk-gold text-[12.5px] font-bold uppercase tracking-[0.12em] rounded-[2px] transition-colors shadow-[0_8px_20px_rgba(174,143,45,0.25)] disabled:bg-[#E6E4DF] disabled:border-[#E6E4DF] disabled:text-[#555555] disabled:shadow-none disabled:hover:bg-[#E6E4DF] dark:disabled:bg-white/10 dark:disabled:border-white/10 dark:disabled:text-white/70 disabled:cursor-not-allowed cursor-pointer"
          >
            {full ? words.add_button : `Choose ${count - picks.length} more`}
          </button>
        </div>
      </div>
    </div>
  );
}
