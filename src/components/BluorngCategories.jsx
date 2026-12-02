import React, { useState } from 'react';
import { motion } from 'framer-motion';
import FullImage from './FullImage.jsx';
import { useGo } from '../cms/useSite';

// 6 Curated Categories - Pure, Minimal Haute Luxury Olfactory Families


/** Section "category_tiles": every label, tile, image and link comes from the CMS. */
export default function BluorngCategories({ config = {} }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const go = useGo();
  const CATEGORY_ITEMS = (config.items || []).map((it, i) => ({ ...it, id: `cat-${i}` }));
  const onSelectCategory = (link) => go(link);

  return (
    <section id="shop-by-category" className="relative w-full bg-[#FFFFFF] dark:bg-tk-night py-8 sm:py-14 overflow-hidden select-none transition-colors duration-300 scroll-mt-20">
      <div className="relative z-10 w-full px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12">
        
        {/* ================= EDITORIAL HEADER ================= */}
        <div className="flex items-end justify-between mb-5">
          <div>
            <span className="sf-eyebrow">
              {config.eyebrow}
            </span>
            <h2 className="sf-title">
              {config.heading}
            </h2>
          </div>

          <button
            onClick={() => onSelectCategory(config.view_all_link)}
            className="text-[12px] uppercase tracking-[0.12em] text-[#666666] hover:text-tk-ink dark:text-[#88857F] dark:hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer font-normal"
          >
            <span>{config.view_all_label}</span>
            <span className="text-[13px]">→</span>
          </button>
        </div>

        {/* ================= DESKTOP: EXPANDING TILES, EACH A FULL PHOTO ================= */}
        <div className="hidden xl:flex h-[380px] w-full gap-1.5">
          {CATEGORY_ITEMS.map((item, idx) => {
            const isExpanded = activeIdx === idx;
            return (
              <motion.div
                key={item.id}
                layout
                onClick={() => (isExpanded ? onSelectCategory(item.link) : setActiveIdx(idx))}
                onMouseEnter={() => setActiveIdx(idx)}
                transition={{ layout: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }}
                className={`group relative overflow-hidden cursor-pointer rounded-[2px] border ${
                  isExpanded ? 'flex-[3.2] border-tk-gold' : 'flex-1 border-tk-gold/40 hover:border-tk-gold/80'
                }`}
              >
                {/* The photo fills the tile; a dark fade keeps the words readable */}
                <FullImage src={item.image} alt="" mode="cover" imgClassName="transition-transform duration-700 ease-out group-hover:scale-105" />
                <div
                  aria-hidden
                  className={`absolute inset-0 transition-opacity duration-500 ${
                    isExpanded ? 'bg-gradient-to-r from-black/85 via-black/50 to-black/0' : 'bg-gradient-to-t from-black/85 via-black/40 to-black/20'
                  }`}
                />

                {/* Numeral and count */}
                <div className="relative z-10 px-4 py-3 flex items-center justify-between text-white/80">
                  <span className={`text-[12px] font-mono tracking-wider ${isExpanded ? 'text-tk-gold' : ''}`}>{item.numeral}</span>
                  <span className="text-[11.5px] uppercase tracking-wider">{(item.count_label || '').split(' ')[0]}</span>
                </div>

                {isExpanded ? (
                  <motion.div
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: 0.08 }}
                    className="absolute inset-x-0 bottom-0 z-10 p-6 max-w-[70%] text-white"
                  >
                    {item.concentration && <span className="text-[11.5px] uppercase tracking-[0.14em] text-tk-gold font-medium block mb-1">{item.concentration}</span>}
                    <h3 className="text-[26px] font-normal uppercase tracking-tight leading-tight">{item.title}</h3>
                    {item.subtitle && <p className="text-[12.5px] text-white/80 mt-1">{item.subtitle}</p>}
                    {item.description && <p className="text-[12.5px] text-white/75 leading-relaxed mt-1.5 line-clamp-2 max-w-sm">{item.description}</p>}
                    {item.notes && (
                      <p className="text-[12px] uppercase tracking-wider text-white/70 mt-2.5">
                        {config.notes_label} <span className="text-white font-medium">{item.notes}</span>
                      </p>
                    )}
                    <div className="pt-4 flex items-center flex-wrap gap-x-4 gap-y-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectCategory(item.link);
                        }}
                        className="h-10 px-5 inline-flex items-center gap-2 bg-tk-gold text-tk-night text-[12px] uppercase tracking-[0.12em] font-semibold rounded-[2px] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>{config.cta_label || 'Shop now'}</span>
                        <span>→</span>
                      </button>
                      <span className="text-[12px] uppercase tracking-wider text-white/75 whitespace-nowrap">{item.count_label}</span>
                    </div>
                  </motion.div>
                ) : (
                  <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center pb-5">
                    <span className="text-[12.5px] font-medium uppercase tracking-[0.16em] text-white whitespace-nowrap [writing-mode:vertical-rl] rotate-180 max-h-[230px] overflow-hidden text-ellipsis">
                      {item.title}
                    </span>
                    <span className="mt-3 w-4 h-[2px] bg-tk-gold" />
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* ================= PHONES AND TABLETS: A GRID OF FULL PHOTOS ================= */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 xl:hidden">
          {CATEGORY_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectCategory(item.link)}
              className="group relative w-full aspect-[4/5] overflow-hidden rounded-[2px] border border-tk-gold-line dark:border-tk-gold/60 text-left cursor-pointer select-none active:opacity-80"
            >
              <FullImage src={item.image} alt="" mode="cover" imgClassName="transition-transform duration-500 group-hover:scale-105" />
              <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 p-3 text-white">
                <span className="block text-[13px] font-semibold uppercase tracking-[0.08em] leading-tight">{item.title}</span>
                <span className="block mt-0.5 text-[11.5px] uppercase tracking-wider text-tk-gold">{item.count_label}</span>
              </span>
            </button>
          ))}
        </div>

      </div>
    </section>
  );
}
