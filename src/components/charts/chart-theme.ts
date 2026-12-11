/** Series colours as CSS variables (from the designs' Chart.js configs). Order is fixed, never cycled. */
export const SERIES = ["var(--brand-600)", "var(--accent-700)", "var(--info-500)", "var(--brand-300)"] as const;

export type ValueFormat = (n: number) => string;

/** "Nice" axis ticks from 0 to ≥ max. */
export function niceTicks(max: number, count = 5): number[] {
  if (max <= 0) return [0, 1, 2, 3, 4].map((i) => i * (count > 4 ? 1 : 1));
  const raw = max / (count - 1);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  return Array.from({ length: count }, (_, i) => Math.round(i * step * 100) / 100);
}
