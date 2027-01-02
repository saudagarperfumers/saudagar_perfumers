import { TextInput } from './Field';

export interface ListFilter {
  label: string;
  value: string;
  onChange: (v: string) => void;
  /** [value, words] pairs; the first is usually ['', 'All …']. */
  options: readonly (readonly [string, string])[];
}

/** The search box and filters above an admin list. */
export function ListTools({ search, onSearch, placeholder, filters = [], className = 'mb-4' }: { search: string; onSearch: (v: string) => void; placeholder: string; filters?: ListFilter[]; className?: string }) {
  return (
    <div className={`flex flex-col sm:flex-row sm:flex-wrap gap-3 ${className}`}>
      <TextInput type="search" placeholder={placeholder} aria-label={placeholder} value={search} onChange={(e) => onSearch(e.target.value)} className="sm:max-w-[300px]" />
      {filters.map((f) => (
        <select key={f.label} aria-label={f.label} value={f.value} onChange={(e) => f.onChange(e.target.value)} className="border border-[#C4C1B9] px-2 py-2 text-[14px] bg-white sm:max-w-[240px]">
          {f.options.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      ))}
    </div>
  );
}

/** True when every typed word appears somewhere in the given texts. An empty search matches everything. */
export function matches(search: string, ...texts: (string | null | undefined)[]): boolean {
  const hay = texts.filter(Boolean).join(' ').toLowerCase();
  return search.trim().toLowerCase().split(/\s+/).every((w) => hay.includes(w));
}

export const SHOWN_OPTIONS = [['', 'Shown and hidden'], ['on', 'Shown only'], ['off', 'Hidden only']] as const;
export const isShown = (filter: string, on: boolean) => !filter || (filter === 'on') === on;
