import PageLoader from '../components/PageLoader';
import ServiceDown from '../components/ServiceDown';
import React, { useMemo } from 'react';
import { useShopWords } from '../cms/shopWords';
import { Link } from 'react-router';
import { useCatalogFilters } from './catalog/hooks';
import ListingHeader from './ListingHeader.jsx';
import PageNav from './PageNav.jsx';
import { usePaged } from '../lib/paging';
import { paths } from '../app/paths';

/** Every note, grouped by note family; each links to the perfumes that contain it. */
export default function NotesIndexPage() {
  const { data, isPending, error } = useCatalogFilters();
  const words = useShopWords();

  const groups = useMemo(() => {
    if (!data) return [];
    const families = data.options?.note_family ?? [];
    const bySlug = new Map(families.map((f) => [f.slug, { label: f.label, notes: [] }]));
    const other = { label: 'More notes', notes: [] };
    for (const n of data.notes ?? []) (bySlug.get(n.family) ?? other).notes.push(n);
    return [...bySlug.values(), other].filter((g) => g.notes.length > 0);
  }, [data]);
  // One page holds 40 notes; family headings repeat on the page where the family continues.
  const flat = useMemo(() => groups.flatMap((g) => g.notes.map((n) => ({ ...n, group: g.label }))), [groups]);
  const paged = usePaged(flat, 40);
  const pageGroups = useMemo(() => {
    const out = [];
    for (const n of paged.rows) {
      const last = out[out.length - 1];
      if (last && last.label === n.group) last.notes.push(n);
      else out.push({ label: n.group, notes: [n] });
    }
    return out;
  }, [paged.rows]);

  if (isPending) return <PageLoader />;
  if (error && !data) return <ServiceDown />;

  return (
    <div className="w-full min-h-screen bg-white dark:bg-tk-night text-tk-ink dark:text-white pb-12">
      <ListingHeader eyebrow={words.notes_eyebrow} title={words.notes_title} description={words.notes_text} />
      <div className="px-4 sm:px-8 lg:px-12 py-12 space-y-12">
        {pageGroups.map((g) => (
          <section key={g.label}>
            <h2 className="text-[12px] uppercase tracking-[0.18em] text-tk-accent-ink dark:text-tk-accent-night mb-4">{g.label}</h2>
            <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-6 gap-y-3">
              {g.notes.map((n) => (
                <li key={n.slug}>
                  <Link to={paths.note(n.slug)} className="flex items-center gap-3 text-[13px] hover:text-tk-accent dark:hover:text-tk-accent-night transition-colors">
                    {n.image ? (
                      <img src={n.image} alt="" className="w-8 h-8 rounded-full object-cover bg-[#F4F3EE] dark:bg-white/5" loading="lazy" />
                    ) : (
                      <span className="w-8 h-8 rounded-full bg-[#F4F3EE] dark:bg-white/5 flex items-center justify-center text-[12px] text-tk-accent-ink dark:text-tk-accent-night shrink-0">
                        {n.name.charAt(0)}
                      </span>
                    )}
                    <span className="truncate">{n.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <PageNav
          page={paged.page}
          pageCount={paged.pageCount}
          label="Note pages"
          onPage={(p) => {
            paged.setPage(p);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </div>
    </div>
  );
}
