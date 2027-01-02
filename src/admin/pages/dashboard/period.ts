export interface Day { day: string; revenue: number; orders: number }

/** Today in India, as YYYY-MM-DD. */
export const todayIST = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

const nice = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** "last 30 days", or "1 Nov 2026 to 15 Dec 2026" for a custom range. */
export function periodLabel(days: number, range: { from: string; to: string } | null): string {
  if (!range) return `last ${days} days`;
  const [a, b] = [range.from, range.to].sort();
  return a === b ? nice(a) : `${nice(a)} to ${nice(b)}`;
}

/** One bar a day up to about three months; longer ranges are added up by month so the bars stay readable. */
export function chartBars(series: Day[]): { bars: Day[]; monthly: boolean } {
  if (series.length <= 93) return { bars: series, monthly: false };
  const by = new Map<string, Day>();
  for (const d of series) {
    const day = `${d.day.slice(0, 7)}-01`;
    const m = by.get(day) ?? { day, revenue: 0, orders: 0 };
    by.set(day, { day, revenue: m.revenue + Number(d.revenue), orders: m.orders + d.orders });
  }
  return { bars: [...by.values()], monthly: true };
}
