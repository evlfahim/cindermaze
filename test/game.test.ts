import { describe, it, expect } from 'vitest';
import { generateMaze, solveMaze } from '../src/core/maze';
import { Game } from '../src/core/game';

function makeGame(seed = 'test-seed') {
  const maze = generateMaze(seed, 5, 5);
  return new Game(maze);
}

describe('Game state machine', () => {
  it('starts idle and ignores moves', () => {
    const g = makeGame();
    expect(g.getStatus()).toBe('idle');
    expect(g.move(1, 0)).toBe(false);
  });

  it('transitions idle -> playing on start', () => {
    const g = makeGame();
    g.start();
    expect(g.getStatus()).toBe('playing');
  });

  it('moves player and counts steps', () => {
    const g = makeGame();
    g.start();
    const start = g.getPlayer();
    // find a valid move
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    let moved = false;
    for (const [dx,dy] of dirs) {
      if (g.move(dx,dy)) { moved = true; break; }
    }
    expect(moved).toBe(true);
    expect(g.getSteps()).toBe(1);
    expect(g.getPlayer()).not.toEqual(start);
  });

  it('rejects moves into walls', () => {
    const g = makeGame();
    g.start();
    // start is at (1,1); try all moves, count accepted
    let accepted = 0;
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const before = g.getSteps();
      if (g.move(dx,dy)) accepted++;
      else expect(g.getSteps()).toBe(before);
    }
    expect(accepted).toBeGreaterThan(0);
  });

  it('wins when reaching end', () => {
    const maze = generateMaze('win-seed', 3, 3);
    const g = new Game(maze);
    g.start();
    // teleport-ish: walk via solveMaze path
    const path = solveMaze(maze)!;
    for (let i = 1; i < path.length; i++) {
      const dx = path[i].x - path[i-1].x;
      const dy = path[i].y - path[i-1].y;
      g.move(dx, dy);
    }
    expect(g.getStatus()).toBe('won');
    expect(g.score()).toBeGreaterThan(0);
  });

  it('loses when exposure maxes out', () => {
    const g = makeGame();
    g.start();
    // force heat at player cell
    g.embers.ignite(g.getPlayer().x, g.getPlayer().y);
    for (let i = 0; i < 200; i++) g.update(0.1);
    expect(g.getStatus()).toBe('lost');
  });

  it('reset returns to idle and clears state', () => {
    const g = makeGame();
    g.start();
    g.update(0.5);
    g.reset();
    expect(g.getStatus()).toBe('idle');
    expect(g.getTime()).toBe(0);
    expect(g.getSteps()).toBe(0);
    expect(g.getPlayer()).toEqual(g.maze.start);
  });

  it('score is 0 before winning', () => {
    const g = makeGame();
    g.start();
    expect(g.score()).toBe(0);
  });
});
