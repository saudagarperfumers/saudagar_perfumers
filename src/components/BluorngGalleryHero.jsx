import FullImage from './FullImage.jsx';
import React from 'react';
import { motion } from 'framer-motion';
import { useGo } from '../cms/useSite';
import ScrollReveal, { StaggerContainer, StaggerItem } from './motion/ScrollReveal.jsx';

/** Section "gallery_tiles": the three large editorial tiles, edited in the CMS. */
export default function BluorngGalleryHero({ config = {} }) {
  const go = useGo();
  const tileCurations = (config.tiles || []).map((t, i) => ({ ...t, id: `tile-${i}` }));

  return (
    <section className="relative w-full bg-[#FFFFFF] dark:bg-tk-night py-12 sm:py-16 overflow-hidden transition-colors duration-300">
      <div className="relative z-10 w-full px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12">
        
        {/* ================= EDITORIAL GALLERY TITLE (Borderless, Minimal) ================= */}
        <ScrollReveal variant="fade-up" className="flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-8 mb-8 sm:mb-12">
          <div>
            <span className="sf-eyebrow">
              {config.eyebrow}
            </span>
            <h2 className="sf-title">
              {config.heading}
            </h2>
            <p className="sf-lead">
              {config.text}
            </p>
          </div>

          <div className="text-[12px] font-normal text-[#666666] dark:text-[#A09D96] tracking-wider uppercase hidden md:flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-tk-accent dark:bg-tk-accent-night" />
            <span>{config.side_label}</span>
          </div>
        </ScrollReveal>

        {/* Gallery Container of 3 Large Editorial Tiles */}
        <StaggerContainer staggerDelay={0.08} className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {tileCurations.map((tile) => (
            <StaggerItem key={tile.id}>
              <motion.div
                whileHover={{ y: -4 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => go(tile.link)}
                className="group relative cursor-pointer w-full aspect-[4/5] sm:aspect-[3/4] overflow-hidden rounded-[2px] border border-tk-gold-line/70 dark:border-tk-gold/60 bg-[#141318] text-white"
              >
                {/* The photo fills the tile */}
                <FullImage src={tile.image} alt={tile.title} mode="cover" imgClassName="transition-transform duration-700 ease-out group-hover:scale-105" />
                <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/0 pointer-events-none" />

                <span aria-hidden className="absolute top-3 right-3 z-10 w-8 h-8 rounded-[2px] bg-black/40 backdrop-blur-sm text-white group-hover:bg-tk-gold group-hover:text-tk-night flex items-center justify-center text-[13px] transition-colors">
                  ↗
                </span>

                <div className="absolute inset-x-0 bottom-0 z-10 p-5">
                  {tile.kicker && <span className="block text-[11.5px] tracking-[0.14em] uppercase text-tk-gold">{tile.kicker}</span>}
                  <h3 className="mt-1 text-[18px] sm:text-[20px] font-medium tracking-[0.02em] uppercase leading-tight">{tile.title}</h3>
                  {tile.subtitle && <p className="mt-1 text-[12.5px] text-white/80 leading-snug">{tile.subtitle}</p>}
                </div>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}
