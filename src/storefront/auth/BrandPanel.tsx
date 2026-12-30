import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useBlock } from '../../cms/useSite';
import { useShopWords } from '../../cms/shopWords';

/** The brand side of the sign-in pages, computers only: logo, one line about the house, the signature fragrances. */
export default function BrandPanel() {
  const brand = useBlock<Record<string, string>>('brand') || {};
  const words = useShopWords();
  const { data: perfumes = [] } = useQuery({
    queryKey: ['auth-signature'],
    enabled: window.matchMedia('(min-width: 1024px)').matches,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('slug, name, product_notes(position, notes(name))')
        .eq('is_featured', true)
        .eq('is_active', true)
        .order('name')
        .limit(4);
      if (error) throw error;
      return data.map((p) => ({
        slug: p.slug,
        name: p.name,
        notes: [...p.product_notes].sort((a, b) => a.position - b.position).slice(0, 3).map((n) => n.notes?.name).filter(Boolean).join(', '),
      }));
    },
  });
  return (
    <aside className="hidden lg:flex sticky top-0 h-[100svh] flex-col justify-between gap-8 bg-[#141210] text-[#F3EBD8] border-r border-tk-gold/40 px-12 xl:px-16 py-10 xl:py-14 overflow-hidden">
      <img src={brand.logo_dark_bg || '/images/saudagar_logo_gold.png'} alt={brand.name || 'Saudagar Perfumers'} width={1200} height={296} className="w-[210px] xl:w-[240px] h-auto" />
      <p className="font-serif text-[clamp(42px,4.7vw,84px)] leading-[1.02] tracking-[-0.01em] text-balance text-tk-gold">{words.auth_panel_title}</p>
      <div className="min-h-[212px]">
        {perfumes.length > 0 && (
          <>
            <p className="mb-3 text-[14px] text-[#F3EBD8]/75">{words.auth_panel_list}</p>
            <ul>
              {perfumes.map((p) => (
                <li key={p.slug} className="flex items-baseline justify-between gap-6 py-2 border-t border-tk-gold/30">
                  <span className="font-serif text-[23px] xl:text-[26px] leading-tight whitespace-nowrap">{p.name}</span>
                  <span className="min-w-0 truncate text-[13px] text-[#F3EBD8]/75">{p.notes}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </aside>
  );
}
