import React from 'react';
import { Link } from 'react-router';
import { paths } from '../app/paths';
import { useCatalogFilters } from './catalog/hooks';

/**
 * The top of the shop, and of categories and collections without their own picture: name and description beside a
 * photo (Admin → Pages → Category & collection pages), with every main category one tap away.
 */
export default function ShopHeader({ eyebrow, title, description, image, current }) {
  const categories = (useCatalogFilters().data?.categories ?? []).filter((c) => !c.parent_id);
  const link = (on) =>
    `shrink-0 inline-flex items-center h-10 px-4 text-[13.5px] rounded-[2px] border transition-colors ${
      on ? 'bg-tk-gold border-tk-gold text-tk-night font-semibold' : 'border-white/30 text-white hover:border-tk-gold hover:text-tk-gold'
    }`;
  return (
    <section className="w-full bg-[#15110A] text-white border-b-2 border-tk-gold">
      <div className={`grid ${image ? 'lg:grid-cols-[minmax(0,1fr)_42%]' : ''}`}>
        <div className="min-w-0 px-4 sm:px-8 lg:px-12 py-9 sm:py-12 lg:py-14 flex flex-col justify-center">
          {eyebrow && <p className="text-[13.5px] text-tk-gold">{eyebrow}</p>}
          <h1 className="mt-1 font-serif text-[40px] sm:text-[54px] lg:text-[62px] leading-[1.02] break-words">{title || ' '}</h1>
          {description && <p className="mt-3 text-[14.5px] sm:text-[15.5px] leading-relaxed text-white/80 max-w-[52ch]">{description}</p>}
          {categories.length > 0 && (
            <nav aria-label="Shop by category" className="mt-7 -mx-4 px-4 sm:mx-0 sm:px-0 flex sm:flex-wrap gap-2 overflow-x-auto scrollbar-none">
              <Link to={paths.shop} className={link(!current)} aria-current={!current ? 'page' : undefined}>All</Link>
              {categories.map((c) => (
                <Link key={c.id} to={paths.category(c.slug)} className={link(current === c.slug)} aria-current={current === c.slug ? 'page' : undefined}>
                  {c.name}
                </Link>
              ))}
            </nav>
          )}
        </div>
        {image && (
          <div className="relative order-first lg:order-none h-44 sm:h-60 lg:h-auto lg:min-h-[340px]">
            <img src={image} alt="" className="absolute inset-0 w-full h-full object-cover" />
          </div>
        )}
      </div>
    </section>
  );
}
