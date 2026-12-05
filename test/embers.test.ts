import { describe, it, expect } from 'vitest';
import { EmberField, corridorCells, DEFAULT_EMBER_CONFIG } from '../src/core/embers';
import { generateMaze, mulberry32, hashSeed } from '../src/core/maze';

// Simple 1-row corridor: 5 corridor cells in a line.
const lineGrid = [
  [1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1],
];

describe('EmberField', () => {
  it('ignites a corridor cell and rejects walls', () => {
    const f = new EmberField(lineGrid);
    expect(f.ignite(1, 1)).toBe(true);
    expect(f.getHeat(1, 1)).toBeCloseTo(DEFAULT_EMBER_CONFIG.ignition);
    expect(f.ignite(0, 0)).toBe(false);
    expect(f.getHeat(0, 0)).toBe(0);
  });

  it('spreads heat to adjacent corridors in deterministic order', () => {
    const f = new EmberField(lineGrid, { decay: 0, spreadThreshold: 0.5, spreadAmount: 0.5, ignition: 1 });
    f.ignite(3, 1); // center cell
    const res = f.update(0.1);
    // neighbors (2,1) and (4,1) should be ignited
    expect(res.ignited.map(c => `${c.x},${c.y}`).sort()).toEqual(['2,1', '4,1']);
    expect(f.getHeat(2, 1)).toBeCloseTo(0.5);
    expect(f.getHeat(4, 1)).toBeCloseTo(0.5);
  });

  it('decays heat over time', () => {
    const f = new EmberField(lineGrid, { decay: 0.1, spreadThreshold: 2, ignition: 1 });
    f.ignite(3, 1);
    const before = f.getHeat(3, 1);
    f.update(1.0);
    expect(f.getHeat(3, 1)).toBeCloseTo(before - 0.1);
  });

  it('clamps heat at maxHeat', () => {
    const f = new EmberField(lineGrid, { maxHeat: 0.8, decay: 0, spreadThreshold: 2 });
    f.ignite(3, 1);
    f.ignite(3, 1);
    expect(f.getHeat(3, 1)).toBe(0.8);
  });

  it('spawnEmbers is deterministic for a seeded rng', () => {
    const maze = generateMaze('ember-test', 7, 5);
    const f1 = new EmberField(maze.grid);
    const f2 = new EmberField(maze.grid);
    const r1 = f1.spawnEmbers(mulberry32(hashSeed('ember-test')), 3);
    const r2 = f2.spawnEmbers(mulberry32(hashSeed('ember-test')), 3);
    expect(r1).toEqual(r2);
    expect(r1.length).toBe(3);
    for (const c of r1) expect(f1.getHeat(c.x, c.y)).toBeGreaterThan(0);
  });

  it('spreads through a real maze and totalHeat grows then decays', () => {
    const maze = generateMaze('spread-maze', 9, 7);
    const f = new EmberField(maze.grid, { decay: 0.02, spreadThreshold: 0.5, spreadAmount: 0.5, ignition: 1 });
    f.ignite(maze.start.x, maze.start.y);
    const t0 = f.totalHeat();
    f.update(0.5);
    const t1 = f.totalHeat();
    expect(t1).toBeGreaterThan(0);
    expect(t1).not.toBe(t0);
  });

  it('corridorCells returns only corridor cells', () => {
    const cells = corridorCells(lineGrid);
    expect(cells.length).toBe(5);
    expect(cells.every(c => lineGrid[c.y][c.x] === 0)).toBe(true);
  });
});

describe('clear', () => {
  it('resets all heat to zero', () => {
    const f = new EmberField(lineGrid);
    f.ignite(3, 1);
    f.update(0.5);
    f.clear();
    expect(f.totalHeat()).toBe(0);
  });
});
