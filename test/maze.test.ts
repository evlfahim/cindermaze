import { describe, it, expect } from 'vitest';
import { generateMaze, solveMaze, mulberry32, hashSeed } from '../src/core/maze';

describe('mulberry32', () => {
  it('is deterministic for the same seed', () => {
    const a = mulberry32(42), b = mulberry32(42);
    for (let i = 0; i < 100; i++) expect(a()).toBe(b());
  });
  it('produces values in [0, 1)', () => {
    const r = mulberry32(7);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
  it('hashSeed differs for different strings', () => {
    expect(hashSeed('2026-12-05')).not.toBe(hashSeed('2026-12-06'));
  });
});

describe('generateMaze', () => {
  it('is deterministic for the same seed', () => {
    const a = generateMaze('daily-2026-12-05');
    const b = generateMaze('daily-2026-12-05');
    expect(a.grid).toEqual(b.grid);
    expect(a.start).toEqual(b.start);
    expect(a.end).toEqual(b.end);
  });
  it('differs for different seeds', () => {
    const a = generateMaze('seed-a');
    const b = generateMaze('seed-b');
    expect(a.grid).not.toEqual(b.grid);
  });
  it('produces a solvable maze for many seeds', () => {
    for (let i = 0; i < 50; i++) {
      const m = generateMaze(`test-seed-${i}`, 13, 9);
      const path = solveMaze(m);
      expect(path).not.toBeNull();
      expect(path![0]).toEqual(m.start);
      expect(path![path!.length - 1]).toEqual(m.end);
    }
  });
  it('start and end are corridors', () => {
    const m = generateMaze('check-corners');
    expect(m.grid[m.start.y][m.start.x]).toBe(0);
    expect(m.grid[m.end.y][m.end.x]).toBe(0);
  });
});
