import { describe, it, expect } from 'vitest';
import { dateSeed, seedFromUrl, resolveSeed } from '../src/core/seed';

describe('seed resolution', () => {
  it('formats date as YYYY-MM-DD', () => {
    expect(dateSeed(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
  it('reads seed from URL', () => {
    expect(seedFromUrl('http://x/?seed=abc')).toBe('abc');
    expect(seedFromUrl('http://x/?seed=')).toBeNull();
    expect(seedFromUrl('http://x/')).toBeNull();
  });
  it('URL override wins over date', () => {
    expect(resolveSeed('http://x/?seed=custom', new Date(2026, 0, 5))).toBe('custom');
    expect(resolveSeed('http://x/', new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('isDailySeed', () => {
  it('detects daily vs custom seeds', async () => {
    const { isDailySeed } = await import('../src/core/seed');
    const now = new Date(2026, 0, 5);
    expect(isDailySeed('2026-01-05', now)).toBe(true);
    expect(isDailySeed('custom', now)).toBe(false);
  });
});
