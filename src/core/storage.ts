// Best-time/score persistence. Pure logic; storage injected (localStorage in app, fake in tests).

export interface BestRecord {
  time: number;
  score: number;
  steps: number;
  date: string; // ISO date of the run
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function bestKey(seed: string): string {
  return `cindermaze:best:${seed}`;
}

export function loadBest(storage: StorageLike, seed: string): BestRecord | null {
  try {
    const raw = storage.getItem(bestKey(seed));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BestRecord>;
    if (typeof parsed.time !== 'number' || typeof parsed.score !== 'number') return null;
    return {
      time: parsed.time,
      score: parsed.score,
      steps: typeof parsed.steps === 'number' ? parsed.steps : 0,
      date: typeof parsed.date === 'string' ? parsed.date : '',
    };
  } catch {
    return null;
  }
}

/** Record a run; keeps the better (faster time, higher score) result. Returns the stored best. */
export function saveBest(storage: StorageLike, seed: string, run: { time: number; score: number; steps: number }, date = new Date().toISOString().slice(0, 10)): BestRecord {
  const prev = loadBest(storage, seed);
  const better = !prev || run.time < prev.time || (run.time === prev.time && run.score > prev.score);
  const best: BestRecord = better
    ? { time: run.time, score: run.score, steps: run.steps, date }
    : prev;
  try {
    storage.setItem(bestKey(seed), JSON.stringify(best));
  } catch {
    // storage unavailable (private mode, quota) — best is best-effort
  }
  return best;
}
