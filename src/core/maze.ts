// Seeded PRNG (mulberry32) and maze generator. Pure TypeScript, no DOM.

export type Rng = () => number;

/** Hash a string seed into a 32-bit integer (FNV-1a). */
export function hashSeed(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: deterministic PRNG returning floats in [0, 1). */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Maze {
  cols: number;
  rows: number;
  /** 1 = wall, 0 = corridor. Grid is (rows*2+1) x (cols*2+1). */
  grid: number[][];
  start: { x: number; y: number };
  end: { x: number; y: number };
}

/**
 * Generate a perfect maze (recursive backtracker) on a cols x rows cell grid.
 * Grid coordinates: corridors at odd x/y, walls at even.
 */
export function generateMaze(seed: string, cols = 15, rows = 11): Maze {
  if (cols < 2 || rows < 2) throw new Error('maze must be at least 2x2 cells');
  const rng = mulberry32(hashSeed(seed));
  const w = cols * 2 + 1;
  const h = rows * 2 + 1;
  const grid: number[][] = Array.from({ length: h }, () => Array(w).fill(1));
  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));

  const stack: Array<[number, number]> = [[0, 0]];
  visited[0][0] = true;
  grid[1][1] = 0;

  while (stack.length > 0) {
    const [cx, cy] = stack[stack.length - 1];
    const dirs: Array<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    // shuffle
    for (let i = dirs.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [dirs[i], dirs[j]] = [dirs[j], dirs[i]];
    }
    let moved = false;
    for (const [dx, dy] of dirs) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || visited[ny][nx]) continue;
      visited[ny][nx] = true;
      grid[cy * 2 + 1 + dy][cx * 2 + 1 + dx] = 0; // wall between
      grid[ny * 2 + 1][nx * 2 + 1] = 0;
      stack.push([nx, ny]);
      moved = true;
      break;
    }
    if (!moved) stack.pop();
  }

  return {
    cols,
    rows,
    grid,
    start: { x: 1, y: 1 },
    end: { x: w - 2, y: h - 2 },
  };
}

/** BFS path from start to end; returns list of cells or null if unreachable. */
export function solveMaze(maze: Maze): Array<{ x: number; y: number }> | null {
  const { grid, cols, rows } = maze;
  const w = grid[0].length, h = grid.length;
  const key = (x: number, y: number) => y * w + x;
  const prev = new Map<number, number>();
  const seen = new Set<number>([key(maze.start.x, maze.start.y)]);
  const queue: Array<{ x: number; y: number }> = [{ ...maze.start }];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.x === maze.end.x && cur.y === maze.end.y) {
      const path: Array<{ x: number; y: number }> = [];
      let k = key(cur.x, cur.y);
      let node = { x: cur.x, y: cur.y };
      while (true) {
        path.push(node);
        const p = prev.get(k);
        if (p === undefined) break;
        node = { x: p % w, y: Math.floor(p / w) };
        k = p;
      }
      return path.reverse();
    }
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (grid[ny][nx] !== 0) continue;
      const k = key(nx, ny);
      if (seen.has(k)) continue;
      seen.add(k);
      prev.set(k, key(cur.x, cur.y));
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}
