import React from 'react';
import FullImage from './FullImage.jsx';
import { formatINR } from '../lib/money';
import { usePagedSourceProducts } from '../cms/useSourceProducts';
import PageNav from '../storefront/PageNav.jsx';
import { useGo } from '../cms/useSite';

/** One set: the photo, what it holds, its size and price, and add to bag. The name's link covers the whole card. */
function SetCard({ product, onSelectProduct, onQuickBuy }) {
  const soldOut = product.sizes?.length > 0 && product.sizes.every((s) => s.stock <= 0);
  const size = product.sizes?.length === 1 ? product.sizes[0].label : '';
  const was = product.compareAtPrice > product.price ? product.compareAtPrice : null;
  return (
    <article className="group relative grid grid-cols-[38%_minmax(0,1fr)] h-full bg-white dark:bg-[#1B1710] border border-tk-gold-line/60 dark:border-tk-gold/40 hover:border-tk-gold-line dark:hover:border-tk-gold rounded-[2px] overflow-hidden transition-colors">
      <div className="relative min-h-[190px] overflow-hidden bg-[#F8F7F5] dark:bg-[#141318]">
        <FullImage src={product.image} alt="" imgClassName="group-hover:scale-105 transition-transform duration-700 ease-out" />
      </div>
      <div className="min-w-0 p-4 sm:p-5 flex flex-col">
        {size && <p className="text-[13px] font-medium text-tk-accent-ink dark:text-tk-gold">{size}</p>}
        <h3 className="mt-0.5 text-[15px] sm:text-[17px] leading-snug text-tk-ink dark:text-white">
          <button type="button" onClick={() => onSelectProduct?.(product.id)} className="text-left cursor-pointer after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-tk-accent">
            {product.name}
          </button>
        </h3>
        {product.description && <p className="mt-1.5 text-[13px] leading-relaxed text-[#555555] dark:text-white/70 line-clamp-3">{product.description}</p>}
        <div className="mt-auto pt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <p className="text-[16px] font-medium tabular-nums text-tk-ink dark:text-white">
            {formatINR(product.price)}
            {was && <span className="ml-2 text-[13px] font-normal line-through text-[#707070] dark:text-white/60">{formatINR(was)}</span>}
          </p>
          {soldOut ? (
            <span className="text-[13px] text-[#5C5C5C] dark:text-white/70">Sold out</span>
          ) : (
            <button
              type="button"
              onClick={() => onQuickBuy?.(product)}
              aria-label={`Add ${product.name} to bag`}
              className="relative z-10 h-10 px-4 text-[13px] font-medium rounded-[2px] bg-tk-ink text-white hover:bg-tk-accent dark:bg-tk-gold dark:text-tk-night dark:hover:bg-tk-accent-night transition-colors cursor-pointer"
            >
              Add to bag
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

/** Section "product_showcase": gift sets in a framed box, like the printed gift box itself. Words and products come from the CMS. */
export default function BluorngCustomExclusive({ onSelectProduct, onQuickBuy, config = {} }) {
  const go = useGo();
  const { products, page, pageCount, setPage } = usePagedSourceProducts(config.source);
  const boxRef = React.useRef(null);
  const goToPage = (p) => {
    setPage(p);
    if ((boxRef.current?.getBoundingClientRect().top ?? 0) < 0) boxRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section ref={boxRef} className="w-full bg-white dark:bg-tk-night px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 py-10 sm:py-16 transition-colors duration-300">
      <div className="border border-tk-gold-line dark:border-tk-gold p-1.5 rounded-[2px]">
        <div className="border border-tk-gold-line/50 dark:border-tk-gold/50 bg-[#FAF4E4] dark:bg-[#15110A] px-4 sm:px-8 lg:px-10 py-8 sm:py-10 rounded-[2px] grid gap-7 lg:gap-10 xl:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
          <div className="xl:self-center">
            {config.eyebrow && <p className="text-[13.5px] text-tk-accent-ink dark:text-tk-gold">{config.eyebrow}</p>}
            <h2 className="font-serif text-[36px] sm:text-[46px] leading-[1.05] text-tk-ink dark:text-white">{config.heading}</h2>
            {config.text && <p className="mt-3 max-w-[46ch] text-[14.5px] leading-relaxed text-[#4F4A3C] dark:text-white/75">{config.text}</p>}
            {config.side_label && <p className="mt-3 text-[13px] text-[#4F4A3C] dark:text-white/70">{config.side_label}</p>}
            {config.cta_label && (
              <button type="button" onClick={() => go(config.cta_link)} className="mt-5 h-11 px-5 text-[13.5px] font-medium rounded-[2px] border border-tk-ink dark:border-tk-gold text-tk-ink dark:text-tk-gold hover:bg-tk-ink hover:text-white dark:hover:bg-tk-gold dark:hover:text-tk-night transition-colors cursor-pointer">
                {config.cta_label}
              </button>
            )}
          </div>
          <div className="min-w-0">
            <div className="grid gap-4 md:grid-cols-2">
              {products.map((p) => (
                <SetCard key={p.id} product={p} onSelectProduct={onSelectProduct} onQuickBuy={onQuickBuy} />
              ))}
            </div>
            <PageNav page={page} pageCount={pageCount} onPage={goToPage} label={`${config.heading || 'Product'} pages`} />
          </div>
        </div>
      </div>
    </section>
  );
}
