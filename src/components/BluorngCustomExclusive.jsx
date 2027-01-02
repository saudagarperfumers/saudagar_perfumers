import React from 'react';
import { formatINR } from '../lib/money';
import { usePagedSourceProducts } from '../cms/useSourceProducts';
import PageNav from '../storefront/PageNav.jsx';
import { useGo } from '../cms/useSite';

/** One set: a big photo, its size, what it holds, price and add to bag. The name's link covers the whole card. */
function SetCard({ product, onSelectProduct, onQuickBuy }) {
  const soldOut = product.sizes?.length > 0 && product.sizes.every((s) => s.stock <= 0);
  const size = product.sizes?.length === 1 ? product.sizes[0].label : '';
  const was = product.compareAtPrice > product.price ? product.compareAtPrice : null;
  return (
    <article className="group relative flex flex-col h-full bg-[#2A0811] border border-tk-gold/50 hover:border-tk-gold rounded-[2px] overflow-hidden transition-colors">
      <div className="relative aspect-square overflow-hidden bg-white">
        <img src={product.image} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out" />
        {size && <span className="absolute left-0 bottom-0 px-3 py-1.5 text-[13px] sm:text-[14px] font-semibold bg-tk-gold text-tk-night">{size}</span>}
      </div>
      <div className="flex-1 p-3.5 sm:p-5 flex flex-col">
        <h3 className="text-[14.5px] sm:text-[17px] leading-snug text-white">
          <button type="button" onClick={() => onSelectProduct?.(product.id)} className="text-left cursor-pointer after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-tk-gold">
            {product.name}
          </button>
        </h3>
        {product.description && <p className="hidden sm:block sm:line-clamp-3 mt-2 text-[13.5px] leading-relaxed text-white/75">{product.description}</p>}
        <p className="mt-auto pt-3 text-[18px] sm:text-[20px] font-semibold tabular-nums text-tk-gold">
          {formatINR(product.price)}
          {was && <span className="ml-2 text-[13.5px] font-normal line-through text-white/65">{formatINR(was)}</span>}
        </p>
        {soldOut ? (
          <p className="mt-3 h-11 flex items-center justify-center text-[13.5px] border border-white/30 text-white/80">Sold out</p>
        ) : (
          <button
            type="button"
            onClick={() => onQuickBuy?.(product)}
            aria-label={`Add ${product.name} to bag`}
            className="relative z-10 mt-3 w-full h-11 text-[13.5px] font-semibold rounded-[2px] bg-tk-gold text-tk-night hover:bg-white transition-colors cursor-pointer"
          >
            Add to bag
          </button>
        )}
      </div>
    </article>
  );
}

/** Section "product_showcase": gift sets in the wine red and gold of the printed gift box, in both themes. Words and products come from the CMS. */
export default function BluorngCustomExclusive({ onSelectProduct, onQuickBuy, config = {} }) {
  const go = useGo();
  const { products, page, pageCount, setPage } = usePagedSourceProducts(config.source);
  const boxRef = React.useRef(null);
  const goToPage = (p) => {
    setPage(p);
    if ((boxRef.current?.getBoundingClientRect().top ?? 0) < 0) boxRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section ref={boxRef} className="w-full bg-white dark:bg-tk-night px-3 sm:px-6 md:px-8 lg:px-10 xl:px-12 py-8 sm:py-14 transition-colors duration-300">
      <div className="bg-[#4A0E1E] p-2 sm:p-3 rounded-[2px]">
        <div className="border border-tk-gold px-3.5 sm:px-8 lg:px-10 py-8 sm:py-11 rounded-[2px]">
          <div className="mb-7 sm:mb-9 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
            <div>
              {config.eyebrow && <p className="text-[13.5px] text-tk-gold">{config.eyebrow}</p>}
              <h2 className="font-serif text-[40px] sm:text-[56px] leading-[1.02] text-tk-gold">{config.heading}</h2>
              {config.text && <p className="mt-3 max-w-[52ch] text-[15px] sm:text-[16px] leading-relaxed text-white/90">{config.text}</p>}
              {config.side_label && <p className="mt-2 text-[13.5px] text-white/75">{config.side_label}</p>}
            </div>
            {config.cta_label && (
              <button type="button" onClick={() => go(config.cta_link)} className="self-start sm:self-auto shrink-0 h-11 px-6 text-[14px] font-medium rounded-[2px] border border-tk-gold text-tk-gold hover:bg-tk-gold hover:text-tk-night transition-colors cursor-pointer">
                {config.cta_label}
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {products.map((p) => (
              <SetCard key={p.id} product={p} onSelectProduct={onSelectProduct} onQuickBuy={onQuickBuy} />
            ))}
          </div>
          {/* The page numbers use their dark-theme colours, as they sit on wine red. */}
          <div className="dark">
            <PageNav page={page} pageCount={pageCount} onPage={goToPage} label={`${config.heading || 'Product'} pages`} />
          </div>
        </div>
      </div>
    </section>
  );
}
