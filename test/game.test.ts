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

describe('heat-affected movement', () => {
  it('blocks moves into cells at/above blockHeat', () => {
    const g = makeGame();
    g.start();
    const start = g.getPlayer();
    // ignite all corridor neighbors of start
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = start.x+dx, ny = start.y+dy;
      if (g.maze.grid[ny]?.[nx] === 0) g.embers.ignite(nx, ny);
    }
    // ignite neighbors to full heat
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = start.x+dx, ny = start.y+dy;
      if (g.maze.grid[ny]?.[nx] === 0) g.embers.ignite(nx, ny);
    }
    let moved = false;
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      if (g.move(dx,dy)) moved = true;
    }
    // all neighbors hot (>= blockHeat after double ignite) -> no move
    expect(moved).toBe(false);
  });

  it('slows moves into warm cells by adding time', () => {
    const g = makeGame();
    g.start();
    const start = g.getPlayer();
    // find a corridor neighbor and set heat between slowHeat and blockHeat
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    let target: {x:number,y:number}|null = null;
    for (const [dx,dy] of dirs) {
      const nx = start.x+dx, ny = start.y+dy;
      if (g.maze.grid[ny]?.[nx] === 0) { target = {x:nx,y:ny}; break; }
    }
    expect(target).not.toBeNull();
    // set heat to 0.5 (between slowHeat 0.45 and blockHeat 0.85)
    (g.embers as any).heat[target!.y][target!.x] = 0.5;
    const t0 = g.getTime();
    expect(g.move(target!.x - start.x, target!.y - start.y)).toBe(true);
    expect(g.getTime()).toBeCloseTo(t0 + 0.35);
  });

  it('does not slow moves into cool cells', () => {
    const g = makeGame();
    g.start();
    const start = g.getPlayer();
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    for (const [dx,dy] of dirs) {
      const nx = start.x+dx, ny = start.y+dy;
      if (g.maze.grid[ny]?.[nx] === 0) {
        const t0 = g.getTime();
        expect(g.move(dx,dy)).toBe(true);
        expect(g.getTime()).toBe(t0);
        return;
      }
    }
    throw new Error('no corridor neighbor');
  });
});

describe('core ember spawning', () => {
  it('spawns embers out of the box when constructed with a seed', () => {
    const maze = generateMaze('spawn-seed', 5, 5);
    const g = new Game(maze, {}, {}, { seed: 'spawn-seed', emberCount: 4 });
    let hot = 0;
    for (let y = 0; y < maze.grid.length; y++)
      for (let x = 0; x < maze.grid[0].length; x++)
        if (g.embers.getHeat(x, y) > 0) hot++;
    expect(hot).toBeGreaterThan(0);
  });

  it('is deterministic for the same seed', () => {
    const maze = generateMaze('det-seed', 5, 5);
    const a = new Game(maze, {}, {}, { seed: 'det-seed', emberCount: 4 });
    const b = new Game(maze, {}, {}, { seed: 'det-seed', emberCount: 4 });
    for (let y = 0; y < maze.grid.length; y++)
      for (let x = 0; x < maze.grid[0].length; x++)
        expect(a.embers.getHeat(x, y)).toBe(b.embers.getHeat(x, y));
  });

  it('re-spawns embers on reset', () => {
    const maze = generateMaze('reset-seed', 5, 5);
    const g = new Game(maze, {}, {}, { seed: 'reset-seed', emberCount: 4 });
    g.start();
    g.update(0.5);
    g.reset();
    let hot = 0;
    for (let y = 0; y < maze.grid.length; y++)
      for (let x = 0; x < maze.grid[0].length; x++)
        if (g.embers.getHeat(x, y) > 0) hot++;
    expect(hot).toBeGreaterThan(0);
  });

  it('spawns nothing without a seed', () => {
    const maze = generateMaze('no-seed', 5, 5);
    const g = new Game(maze);
    expect(g.embers.totalHeat()).toBe(0);
  });
});

describe('reset consistency', () => {
  it('reset re-seeds embers to the same deterministic positions', () => {
    const maze = generateMaze('reset-consistency', 5, 5);
    const g = new Game(maze, {}, {}, { seed: 'reset-consistency', emberCount: 4 });
    const snapshot = () => {
      const cells: Array<{x:number,y:number}> = [];
      for (let y = 0; y < maze.grid.length; y++)
        for (let x = 0; x < maze.grid[0].length; x++)
          if (g.embers.getHeat(x, y) > 0) cells.push({ x, y });
      return cells;
    };
    const initial = snapshot();
    g.start();
    g.update(0.5);
    g.reset();
    expect(snapshot()).toEqual(initial);
  });

  it('spawnEmbers is idempotent (no double-spawn on repeated calls)', () => {
    const maze = generateMaze('idem-seed', 5, 5);
    const g = new Game(maze, {}, {}, { seed: 'idem-seed', emberCount: 4 });
    const t0 = g.embers.totalHeat();
    g.spawnEmbers();
    g.spawnEmbers();
    expect(g.embers.totalHeat()).toBeCloseTo(t0);
  });
});
