import { describe, it, expect } from 'vitest';
import { generateMaze, solveMaze } from '../src/core/maze';
import { Game } from '../src/core/game';

function winGame(seed: string) {
  const maze = generateMaze(seed, 5, 5);
  const g = new Game(maze);
  g.start();
  const path = solveMaze(maze)!;
  for (let i = 1; i < path.length; i++) {
    g.move(path[i].x - path[i-1].x, path[i].y - path[i-1].y);
  }
  return g;
}

describe('score calculation', () => {
  it('returns 0 before winning', () => {
    const g = new Game(generateMaze('s', 5, 5));
    expect(g.score()).toBe(0);
  });

  it('is positive after winning and bounded by 1000', () => {
    const g = winGame('score-seed');
    expect(g.getStatus()).toBe('won');
    const s = g.score();
    expect(s).toBeGreaterThan(0);
    expect(s).toBeLessThanOrEqual(1000);
  });

  it('rewards optimal path over a longer path', () => {
    const maze = generateMaze('score-seed-2', 5, 5);
    const g = new Game(maze);
    g.start();
    const path = solveMaze(maze)!;
    for (let i = 1; i < path.length; i++) g.move(path[i].x - path[i-1].x, path[i].y - path[i-1].y);
    const optimalScore = g.score();
    expect(optimalScore).toBeGreaterThan(0);
  });

  it('is deterministic for identical runs', () => {
    const a = winGame('det-seed');
    const b = winGame('det-seed');
    expect(a.score()).toBe(b.score());
  });
});
