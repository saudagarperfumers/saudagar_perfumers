import { sanitizeHtml, hasText } from '../../lib/richText';
import React from 'react';
import { useSectionContext } from '../../cms/SectionContext';
import BluorngProductCard from '../../components/BluorngProductCard.jsx';
import BluorngProductReviews from '../../components/BluorngProductReviews.jsx';
import { StaggerContainer, StaggerItem } from '../../components/motion/ScrollReveal.jsx';
import { NotePyramid, AccordBars, ProductAccordions } from '../product/ProductSections.jsx';
import { useSimilarProducts } from '../catalog/hooks';

// Sections that only make sense on the product page or on category/collection pages. They read what the page
// passes in (SectionContext) and render nothing anywhere else.

function SectionHeading({ eyebrow, heading }) {
  if (!eyebrow && !heading) return null;
  return (
    <div className="mb-8">
      {eyebrow && <span className="text-[12px] uppercase tracking-[0.14em] text-tk-accent-ink dark:text-tk-accent-night font-medium">{eyebrow}</span>}
      {heading && <h2 className="text-[22px] sm:text-[26px] font-normal tracking-[-0.015em] text-tk-ink dark:text-white mt-1">{heading}</h2>}
    </div>
  );
}

function ProductGrid({ eyebrow, heading, items, product }) {
  if (!items?.length) return null;
  return (
    <div className="w-full px-6 sm:px-10 lg:px-16 py-16 border-t border-tk-gold-line/60 dark:border-tk-gold/50 bg-[#FFFFFF] dark:bg-tk-night transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        <SectionHeading eyebrow={eyebrow} heading={heading} />
        <StaggerContainer staggerDelay={0.06} className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {items.map((p) => (
            <StaggerItem key={p.id}>
              <BluorngProductCard
                product={p}
                isWishlisted={(product.wishlist ?? []).includes(p.id)}
                onToggleWishlist={product.onToggleWishlist}
                onSelectProduct={product.onSelectProduct}
                onQuickBuy={() => product.onQuickBuy && product.onQuickBuy(p)}
              />
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </div>
  );
}

/** Notes pyramid, accords and the detail accordions of the product. */
export function ProductCompositionSection({ config = {} }) {
  const { product } = useSectionContext();
  if (!product) return null;
  const notes = product.detail.notes;
  const showNotes = config.show_notes !== false && ['top', 'heart', 'base'].some((k) => (notes?.[k] ?? []).length > 0);
  const showAccords = config.show_accords !== false && (product.accords?.length ?? 0) > 0;
  // A set of several perfumes has no single Top/Heart/Base list; its description says what is inside.
  const about = !showNotes && hasText(product.detail.description) ? product.detail.description : null;
  const hasLeft = showNotes || showAccords || !!about;
  return (
    <div className="w-full bg-[#FFFFFF] dark:bg-tk-night border-t border-tk-gold-line/60 dark:border-tk-gold/50 px-6 sm:px-10 lg:px-16 py-14 sm:py-16 transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        {(config.eyebrow || config.heading) && (
          <div className="mb-8">
            {config.eyebrow && <span className="text-[12px] uppercase tracking-[0.16em] text-tk-accent-ink dark:text-tk-gold font-medium">{config.eyebrow}</span>}
            {config.heading && <h2 className="text-[22px] sm:text-[28px] font-normal tracking-[-0.015em] text-tk-ink dark:text-white mt-1">{config.heading}</h2>}
            <span aria-hidden className="block mt-3 w-12 h-[2px] bg-tk-gold-line dark:bg-tk-gold" />
          </div>
        )}
        <div className={`grid grid-cols-1 gap-8 lg:gap-10 items-start ${hasLeft ? 'lg:grid-cols-12' : ''}`}>
          {hasLeft && (
            <div className="lg:col-span-7 xl:col-span-8 space-y-6 min-w-0">
              {showNotes && <NotePyramid notes={product.detail.notes} />}
              {about && (
                <div
                  className="rounded-[2px] border border-tk-gold-line/60 dark:border-tk-gold/45 bg-[#FFFDF8] dark:bg-white/[0.02] p-5 sm:p-6 text-[14.5px] leading-relaxed text-[#3A3A3A] dark:text-white/80 [&_p]:mb-3 [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-[17px] [&_h3]:font-semibold [&_h3]:text-tk-ink dark:[&_h3]:text-white [&_ul]:list-disc [&_ul]:pl-5 [&_li]:mb-1.5 [&_strong]:text-tk-ink dark:[&_strong]:text-white"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(about) }}
                />
              )}
              {showAccords && <AccordBars accords={product.accords} />}
            </div>
          )}
          <div className={`min-w-0 rounded-[2px] border border-tk-gold-line/60 dark:border-tk-gold/45 bg-[#FFFDF8] dark:bg-white/[0.02] px-5 sm:px-6 py-2 ${hasLeft ? 'lg:col-span-5 xl:col-span-4' : 'max-w-3xl'}`}>
            <ProductAccordions
              detail={product.detail}
              selectedSize={product.selectedSize}
              openAccordion={product.openAccordion}
              onToggle={product.toggleAccordion}
              sampleCopy={product.sampleCopy}
              etaText={product.etaText}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductReviewsSection() {
  const { product } = useSectionContext();
  if (!product) return null;
  return <BluorngProductReviews productSlug={product.detail.slug} productName={product.name} />;
}

/** "You may also appreciate": the product's hand-picked products, or similar ones found automatically. */
export function ProductSimilarSection({ config = {} }) {
  const { product } = useSectionContext();
  const limit = Math.min(12, Math.max(1, Number(config.limit) || 4));
  const { products } = useSimilarProducts(product?.detail?.slug, limit);
  if (!product) return null;
  return <ProductGrid eyebrow={config.eyebrow} heading={config.heading} items={products} product={product} />;
}

export function ProductRecentSection({ config = {} }) {
  const { product } = useSectionContext();
  if (!product) return null;
  return <ProductGrid eyebrow={config.eyebrow} heading={config.heading} items={product.recentProducts} product={product} />;
}

/** The category or collection's own top picture (or film) and title. */
export function ListingHeaderSection() {
  const { listing } = useSectionContext();
  return listing ? <>{listing.header}</> : null;
}

/** The products of the category or collection, with filters and sorting. */
export function ListingGridSection() {
  const { listing } = useSectionContext();
  return listing ? <>{listing.grid}</> : null;
}
