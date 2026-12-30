/** Days a campaign takes: the last number of the plan repeats. */
export function campaignDays(people: number, ramp: number[]): number {
  let left = people;
  let day = 0;
  while (left > 0 && ramp.length) left -= ramp[Math.min(day++, ramp.length - 1)];
  return day;
}
/** "50, 100, 200" → [50, 100, 200]; null when a number is missing or not from 1 to 400. */
export function parseRamp(text: string): number[] | null {
  const parts = text.split(',').map((s) => s.trim());
  const ramp = parts.map(Number);
  return ramp.length <= 60 && parts.every((p) => /^\d+$/.test(p)) && ramp.every((n) => n >= 1 && n <= 400) ? ramp : null;
}
