import { describe, it, expect } from 'vitest';
import { loadBest, saveBest, bestKey, StorageLike } from '../src/core/storage';

function fakeStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k)! : null),
    setItem: (k, v) => { data.set(k, v); },
  };
}

describe('best-time persistence', () => {
  it('returns null when nothing stored', () => {
    expect(loadBest(fakeStorage(), 'seed')).toBeNull();
  });

  it('saves and loads a best record', () => {
    const s = fakeStorage();
    saveBest(s, 'seed', { time: 12.5, score: 800, steps: 30 }, '2026-12-05');
    const best = loadBest(s, 'seed');
    expect(best).toEqual({ time: 12.5, score: 800, steps: 30, date: '2026-12-05' });
  });

  it('keeps the faster record', () => {
    const s = fakeStorage();
    saveBest(s, 'seed', { time: 10, score: 900, steps: 30 }, '2026-12-05');
    saveBest(s, 'seed', { time: 20, score: 950, steps: 30 }, '2026-12-05');
    expect(loadBest(s, 'seed')!.time).toBe(10);
  });

  it('keeps the higher score on equal time', () => {
    const s = fakeStorage();
    saveBest(s, 'seed', { time: 10, score: 700, steps: 30 }, '2026-12-05');
    saveBest(s, 'seed', { time: 10, score: 900, steps: 30 }, '2026-12-05');
    expect(loadBest(s, 'seed')!.score).toBe(900);
  });

  it('isolates records per seed', () => {
    const s = fakeStorage();
    saveBest(s, 'a', { time: 5, score: 100, steps: 10 }, '2026-12-05');
    saveBest(s, 'b', { time: 9, score: 200, steps: 10 }, '2026-12-05');
    expect(loadBest(s, 'a')!.time).toBe(5);
    expect(loadBest(s, 'b')!.time).toBe(9);
  });

  it('returns null on corrupt data', () => {
    const s = fakeStorage();
    s.data.set(bestKey('seed'), 'not-json');
    expect(loadBest(s, 'seed')).toBeNull();
  });
});
