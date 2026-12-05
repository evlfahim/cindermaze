// Daily seed resolution. Pure TypeScript, no DOM.

/** Format a Date as a YYYY-MM-DD string (local time). */
export function dateSeed(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Extract the ?seed= parameter from a URL string, or null. */
export function seedFromUrl(url: string): string | null {
  try {
    const u = new URL(url, 'http://localhost');
    const s = u.searchParams.get('seed');
    return s && s.trim() ? s.trim() : null;
  } catch {
    return null;
  }
}

/** Resolve the active seed: URL override wins, otherwise today's date. */
export function resolveSeed(url: string, now: Date = new Date()): string {
  return seedFromUrl(url) ?? dateSeed(now);
}

/** True if the seed is the daily seed for the given date (i.e. not a custom override). */
export function isDailySeed(seed: string, now: Date = new Date()): boolean {
  return seed === dateSeed(now);
}
