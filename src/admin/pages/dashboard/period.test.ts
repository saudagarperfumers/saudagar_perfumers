import { expect, it } from 'vitest';
import { chartBars, periodLabel } from './period';

it('names the period', () => {
  expect(periodLabel(7, null)).toBe('last 7 days');
  expect(periodLabel(7, { from: '2026-12-15', to: '2026-11-01' })).toBe('1 Nov 2026 to 15 Dec 2026');
});

it('adds long ranges up by month and keeps short ones by day', () => {
  const days = Array.from({ length: 120 }, (_, i) => ({ day: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), revenue: 10, orders: 1 }));
  const long = chartBars(days);
  expect(long.monthly).toBe(true);
  expect(long.bars.map((b) => b.orders)).toEqual([31, 28, 31, 30]);
  expect(chartBars(days.slice(0, 90)).bars).toHaveLength(90);
});
