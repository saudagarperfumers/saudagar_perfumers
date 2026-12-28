import PageLoader from '../components/PageLoader';
import ServiceDown from '../components/ServiceDown';
import React from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useShopWords } from '../cms/shopWords';
import { useSEO } from '../lib/seo';
import { paths } from '../app/paths';
import FullImage from '../components/FullImage.jsx';
import ListingHeader from './ListingHeader.jsx';

/** /categories/ — every top-level category (Admin → Categories), each a full photo tile. */
export default function CategoriesPage() {
  const words = useShopWords();
  const { data: categories = [], isPending, error } = useQuery({
    queryKey: ['catalog', 'categories-index'],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('slug, name, description, image_url')
        .eq('is_active', true)
        .is('parent_id', null)
        .order('position');
      if (error) throw error;
      return data ?? [];
    },
  });
  useSEO({ title: words.categories_title, description: words.categories_text });

  if (isPending) return <PageLoader />;
  if (error && categories.length === 0) return <ServiceDown />;

  return (
    <div className="w-full min-h-[70vh] bg-white dark:bg-tk-night text-tk-ink dark:text-white">
      <ListingHeader eyebrow={words.categories_eyebrow} title={words.categories_title} description={words.categories_text} />
      <section className="px-4 sm:px-8 lg:px-12 py-10 sm:py-14 max-w-[1400px] mx-auto">
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link
                to={paths.category(c.slug)}
                className="group relative block w-full aspect-[4/5] overflow-hidden rounded-[2px] border border-tk-gold-line dark:border-tk-gold/60"
              >
                {c.image_url ? (
                  <FullImage src={c.image_url} alt="" mode="cover" imgClassName="transition-transform duration-500 group-hover:scale-105" />
                ) : (
                  <span className="absolute inset-0 bg-[#F4F3EE] dark:bg-white/5" />
                )}
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <span className="block text-[14px] sm:text-[16px] font-semibold uppercase tracking-[0.08em] leading-tight">{c.name}</span>
                  {c.description && <span className="block mt-1 text-[12px] text-white/80 line-clamp-2">{c.description}</span>}
                  <span className="mt-2 inline-flex items-center gap-1.5 text-[11.5px] uppercase tracking-wider text-tk-gold">
                    Shop now <span aria-hidden>→</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
