/** Deterministic PRNG (mulberry32) so mock data is identical on server and client. */
export function seeded(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick<T>(rand: () => number, list: readonly T[]): T {
  return list[Math.floor(rand() * list.length)];
}

export function between(rand: () => number, min: number, max: number): number {
  return Math.floor(min + rand() * (max - min + 1));
}

/** Fixed "today" for mock data — the designs are dated 10 Dec 2026. */
export const MOCK_TODAY = "2026-12-10";

export function isoDaysAgo(days: number, hour = 10, minute = 0): string {
  const base = Date.UTC(2026, 11, 10, hour, minute);
  return new Date(base - days * 86_400_000).toISOString().slice(0, 16);
}
