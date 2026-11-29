import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { formatINR as formatPrice } from '../lib/money';
import { useProductDetail } from '../storefront/catalog/hooks';
import { useBlock } from '../cms/useSite';
import { galleryFrom, imageIndexFor, flyImageFor } from '../storefront/product/sizeImages';

export default function BluorngQuickBuyModal(props) {
  // Hooks must not run after an early return, so the null guard lives in this wrapper.
  if (!props.product) return null;
  return <QuickBuyModalContent {...props} />;
}

function QuickBuyModalContent({
  product,
  wishlist = [],
  onToggleWishlist,
  onClose,
  onAddToCart,
  onViewDetails
}) {
  // Real sizes only; a product with none can't be added.
  const sizes = product.sizes || [];
  const [selectedSize, setSelectedSize] = useState(() => sizes.find((sz) => sz.stock > 0) || sizes[0] || null);
  const [quantity, setQuantity] = useState(1);
  const [isAdded, setIsAdded] = useState(false);

  const currentPrice = selectedSize?.price ?? product.price;
  const maxQty = Math.max(1, Math.min(99, selectedSize?.stock ?? 0));
  const canBuy = !!selectedSize && selectedSize.stock > 0;
  // The photos with their sizes (from the product page data): the picked size's bottle shows and flies into the bag.
  const { data: detail } = useProductDetail(product.slug || product.id);
  const productPageBlock = useBlock('product_page') || {};
  const gallery = useMemo(() => galleryFrom(detail?.media, product.images || [product.image]), [detail?.media, product.images, product.image]);
  const sizeIdx = imageIndexFor(gallery, selectedSize?.variantId);
  const image = (sizeIdx >= 0 ? gallery[sizeIdx].url : gallery[0]?.url) || product.image || '/images/crystal_square_flacon.png';
  const flyImage = flyImageFor(gallery, selectedSize, productPageBlock.set_fly_image, productPageBlock.fly_bottles) || image;

  // Extract key notes chord for olfactive preview
  const notesChord = product.notes
    ? [
        ...(product.notes.heart || []),
        ...(product.notes.top || []),
        ...(product.notes.base || [])
      ].slice(0, 3).join(' · ')
    : product.category || 'Pure Artisan Formulation';

  const concentrationText = product.concentration
    ? product.concentration.split('·')[0].trim()
    : 'Extrait de Parfum';

  const handleAdd = () => {
    if (!canBuy) return;
    setIsAdded(true);
    onAddToCart({
      productId: product.id,
      variantId: selectedSize.variantId,
      size: selectedSize.label,
      name: product.name,
      image,
      flyImage,
      price: currentPrice,
      quantity: Math.min(quantity, maxQty)
    });
    setTimeout(() => {
      setIsAdded(false);
      onClose();
    }, 450);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 sm:p-6 select-none"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 16 }}
        transition={{ ease: [0.16, 1, 0.3, 1], duration: 0.32 }}
        className="relative w-full max-w-[420px] sm:max-w-[680px] lg:max-w-[720px] bg-[#FFFFFF] dark:bg-[#121117] rounded-3xl shadow-[0_32px_80px_rgba(0,0,0,0.32)] dark:shadow-[0_0_80px_rgba(212,175,55,0.06)] border border-tk-gold-line/60 dark:border-tk-gold/50 overflow-hidden text-tk-ink dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Minimal Circle Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-30 w-8 h-8 rounded-[2px] bg-black/5 hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/20 text-[#5F5F5F] hover:text-tk-ink dark:text-[#A09D96] dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close Quick Add"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {/* 2-Column Responsive Card Body (1 col on mobile, 12 cols on sm+) */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 sm:gap-7 items-center p-5 sm:p-7">
          
          {/* ================= LEFT: FLACON ATELIER VITRINE (5 COLS) ================= */}
          <div className="sm:col-span-5 relative w-full h-[210px] sm:h-[320px] rounded-2xl bg-gradient-to-b from-[#F7F6F2] to-[#ECEAE3] dark:from-[#18171E] dark:to-[#121116] flex items-center justify-center p-4 overflow-hidden border border-tk-gold-line/60 dark:border-tk-gold/50">
            {/* Ambient Warm Studio Light Aura */}
            <div className="absolute w-44 h-44 rounded-full bg-amber-400/15 dark:bg-tk-accent-night/10 blur-2xl pointer-events-none" />

            {/* Optional Badge */}
            {product.badge && (
              <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-[2px] text-[11.5px] uppercase tracking-[0.16em] font-semibold bg-white/95 dark:bg-tk-night/95 text-tk-ink dark:text-tk-accent-night shadow-xs border border-black/5 dark:border-tk-gold/50 z-10">
                {product.badge}
              </span>
            )}

            {/* Wishlist Bookmark Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleWishlist && onToggleWishlist(product.id);
              }}
              className="absolute top-3 right-3 z-20 w-7 h-7 rounded-[2px] flex items-center justify-center transition-all duration-200 cursor-pointer bg-white/85 dark:bg-black/60 hover:bg-white dark:hover:bg-black/90 text-tk-ink dark:text-white shadow-xs backdrop-blur-xs"
              title={wishlist.includes(product.id) ? 'Remove from wishlist' : 'Save to wishlist'}
              aria-label="Wishlist"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                className={wishlist.includes(product.id) ? 'text-tk-accent-ink dark:text-tk-accent-night' : 'text-[#666666] dark:text-white/60'}
                fill={wishlist.includes(product.id) ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
              </svg>
            </button>

            {/* Floating Flacon Artwork */}
            <motion.img
              initial={{ scale: 0.92, y: 6 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              whileHover={{ scale: 1.05, y: -4 }}
              src={image}
              alt={product.name}
              className="max-h-[175px] sm:max-h-[250px] w-auto object-contain filter drop-shadow-[0_16px_28px_rgba(0,0,0,0.18)] z-10 cursor-pointer"
              onClick={() => onViewDetails && onViewDetails(product.id)}
              title="Click to view full monograph"
            />

            {/* Flacon Volume Watermark */}
            <span className="absolute bottom-3 left-3 text-[11.5px] uppercase font-mono tracking-wider text-[#666666] dark:text-[#88857F] z-10">
              {product.volume || '50ml / 1.7 FL. OZ.'}
            </span>
          </div>

          {/* ================= RIGHT: MONOGRAPH & PURCHASE ACTIONS (7 COLS) ================= */}
          <div className="sm:col-span-7 flex flex-col justify-between space-y-4">
            
            {/* Monograph Header */}
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11.5px] uppercase tracking-[0.22em] text-tk-accent-ink dark:text-tk-accent-night font-semibold">
                  {concentrationText}
                </span>
                <span className="text-[#CCCCCC] dark:text-white/20">·</span>
                <span className="text-[11.5px] uppercase tracking-[0.16em] text-[#666666] dark:text-[#88857F]">
                  Atelier Edition
                </span>
              </div>

              <h3 className="text-[18px] sm:text-[21px] font-normal uppercase tracking-tight text-tk-ink dark:text-white mt-1 leading-snug">
                {product.name}
              </h3>

              {/* Olfactive Notes Preview */}
              <p className="text-[12.5px] font-normal text-[#5F5F5F] dark:text-[#A09D96] tracking-wide mt-1 line-clamp-1">
                {notesChord}
              </p>

              {/* Price & Value Badge */}
              <div className="mt-2.5 flex items-baseline gap-2.5">
                <span className="text-[20px] font-medium tracking-tight text-tk-ink dark:text-tk-accent-night tabular-nums">
                  {formatPrice(currentPrice)}
                </span>
                {product.compareAtPrice && product.compareAtPrice > currentPrice && (
                  <>
                    <span className="text-[12.5px] text-[#6B6B6B] dark:text-[#777570] line-through tabular-nums">
                      {formatPrice(product.compareAtPrice)}
                    </span>
                    <span className="text-[11.5px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-[2px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                      Privilege
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Size Selector Grid with Capacity and Price */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11.5px] uppercase tracking-[0.16em] font-medium text-[#666666] dark:text-[#88857F]">
                  Select Volume
                </span>
                <span className="text-[12px] text-tk-accent-ink dark:text-tk-accent-night font-mono">
                  {selectedSize ? (selectedSize.stock > 0 ? selectedSize.label : `${selectedSize.label} · sold out`) : 'Unavailable'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {sizes.map((sz) => {
                  const isSelected = selectedSize?.variantId === sz.variantId;
                  return (
                    <button
                      key={sz.variantId}
                      type="button"
                      onClick={() => {
                        setSelectedSize(sz);
                        setQuantity(1);
                      }}
                      className={`py-2 px-2.5 rounded-xl border text-center transition-all duration-200 cursor-pointer ${sz.stock <= 0 ? 'opacity-50 line-through ' : ''}${
                        isSelected
                          ? 'border-tk-ink bg-tk-ink text-white dark:border-tk-accent-night dark:bg-tk-gold dark:text-tk-night shadow-sm font-medium'
                          : 'border-tk-gold-line/60 dark:border-tk-gold/50 bg-[#FAF9F6] dark:bg-[#18171E] text-[#666666] dark:text-[#A09D96] hover:border-tk-gold-line dark:hover:border-tk-gold/90'
                      }`}
                    >
                      <div className="text-[12px] uppercase tracking-wider font-semibold">
                        {sz.label}
                      </div>
                      <div className={`text-[12px] tabular-nums mt-0.5 ${isSelected ? 'opacity-90' : 'text-[#666666] dark:text-[#88857F]'}`}>
                        {formatPrice(sz.price)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action Row: Stepper & Add to Bag CTA */}
            <div className="pt-1 flex items-center gap-3">
              {/* Refined Rounded Stepper */}
              <div className="flex items-center gap-1.5 bg-[#F4F3F0] dark:bg-[#18171E] border border-tk-gold-line/60 dark:border-tk-gold/50 px-2.5 py-1.5 rounded-[2px] text-tk-ink dark:text-white shrink-0">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 flex items-center justify-center text-[15px] text-[#5F5F5F] hover:text-tk-ink dark:hover:text-white cursor-pointer select-none rounded-[2px] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <span className="w-5 text-center text-[12.5px] font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  className="w-8 h-8 flex items-center justify-center text-[15px] text-[#5F5F5F] hover:text-tk-ink dark:hover:text-white cursor-pointer select-none rounded-[2px] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              {/* Primary Luxury CTA */}
              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={handleAdd}
                disabled={!canBuy}
                className="disabled:opacity-50 disabled:cursor-not-allowed flex-1 py-3 px-5 bg-tk-ink hover:bg-tk-accent dark:bg-tk-gold dark:hover:bg-tk-accent-night text-white dark:text-tk-night text-[12px] font-medium uppercase tracking-[0.16em] rounded-[2px] transition-all shadow-md hover:shadow-lg cursor-pointer flex items-center justify-between"
              >
                <span>{isAdded ? 'Added to Bag ✓' : canBuy ? 'Add to Bag' : 'Sold out'}</span>
                <span className="font-semibold tabular-nums ml-2">
                  {formatPrice(currentPrice * Math.min(quantity, maxQty))}
                </span>
              </motion.button>
            </div>

            {/* Atelier Privilege & Monograph Navigation Footer */}
            <div className="pt-2 border-t border-tk-gold-line/60 dark:border-tk-gold/50 flex items-center justify-between text-[12px]">
              <span className="text-[#666666] dark:text-[#88857F] flex items-center gap-1 font-normal">
                <span className="text-tk-accent-ink dark:text-tk-accent-night">✦</span>
                <span>Free samples with every 50 ml</span>
              </span>

              {onViewDetails && (
                <button
                  type="button"
                  onClick={() => onViewDetails(product.id)}
                  className="uppercase tracking-wider text-tk-accent-ink dark:text-tk-accent-night hover:underline cursor-pointer font-medium"
                >
                  View Details →
                </button>
              )}
            </div>

          </div>

        </div>

      </motion.div>
    </motion.div>
  );
}
