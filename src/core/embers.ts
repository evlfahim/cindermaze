// Ember ignition/spread simulation over the maze grid. Pure TypeScript, no DOM.

export interface EmberConfig {
  /** Heat added to a cell when ignited. */
  ignition: number;
  /** Heat lost per second. */
  decay: number;
  /** Heat threshold at which a cell ignites its corridor neighbors. */
  spreadThreshold: number;
  /** Heat added to a neighbor when ignited by a hot cell. */
  spreadAmount: number;
  /** Max heat a cell can hold. */
  maxHeat: number;
}

export const DEFAULT_EMBER_CONFIG: EmberConfig = {
  ignition: 1.0,
  decay: 0.08,
  spreadThreshold: 0.55,
  spreadAmount: 0.45,
  maxHeat: 1.0,
};

export interface EmberTickResult {
  /** Cells newly ignited this tick (in spread order). */
  ignited: Array<{ x: number; y: number }>;
  /** Cells that reached full heat this tick. */
  reachedMax: Array<{ x: number; y: number }>;
}

export class EmberField {
  readonly w: number;
  readonly h: number;
  private readonly grid: number[][];
  private heat: number[][];
  private config: EmberConfig;

  constructor(grid: number[][], config: Partial<EmberConfig> = {}) {
    this.grid = grid;
    this.h = grid.length;
    this.w = grid[0].length;
    this.heat = Array.from({ length: this.h }, () => Array(this.w).fill(0));
    this.config = { ...DEFAULT_EMBER_CONFIG, ...config };
  }

  isCorridor(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h && this.grid[y][x] === 0;
  }

  getHeat(x: number, y: number): number {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.heat[y][x];
  }

  /** Reset all heat to zero. */
  clear(): void {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) this.heat[y][x] = 0;
  }

  /** Directly ignite a cell (e.g. ember spawn). Returns true if it was a corridor. */
  ignite(x: number, y: number): boolean {
    if (!this.isCorridor(x, y)) return false;
    this.heat[y][x] = Math.min(this.config.maxHeat, this.heat[y][x] + this.config.ignition);
    return true;
  }

  /** Spawn embers at corridor cells chosen by the given rng (deterministic). */
  spawnEmbers(rng: () => number, count: number): Array<{ x: number; y: number }> {
    const corridors: Array<{ x: number; y: number }> = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (this.grid[y][x] === 0) corridors.push({ x, y });
    const chosen: Array<{ x: number; y: number }> = [];
    const used = new Set<number>();
    for (let i = 0; i < count && corridors.length > 0; i++) {
      let idx = Math.floor(rng() * corridors.length);
      let guard = 0;
      while (used.has(idx) && guard++ < 1000) idx = Math.floor(rng() * corridors.length);
      const c = corridors[idx];
      used.add(idx);
      this.ignite(c.x, c.y);
      chosen.push(c);
    }
    return chosen;
  }

  /**
   * Advance the simulation by dt seconds.
   * Order: spread (hot cells ignite neighbors), then decay.
   */
  update(dt: number): EmberTickResult {
    const ignited: Array<{ x: number; y: number }> = [];
    const reachedMax: Array<{ x: number; y: number }> = [];
    const additions: Array<{ x: number; y: number; amount: number }> = [];

    // Spread pass: collect additions first so order is deterministic (row-major).
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const h = this.heat[y][x];
        if (h < this.config.spreadThreshold) continue;
        const neighbors = [
          [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1],
        ] as const;
        for (const [nx, ny] of neighbors) {
          if (!this.isCorridor(nx, ny)) continue;
          if (this.heat[ny][nx] >= this.config.spreadThreshold) continue; // already hot
          additions.push({ x: nx, y: ny, amount: this.config.spreadAmount });
        }
      }
    }
    // Apply additions in deterministic order; a cell may be ignited by multiple neighbors.
    const totals = new Map<number, { x: number; y: number; amount: number }>();
    for (const a of additions) {
      const k = a.y * this.w + a.x;
      const cur = totals.get(k);
      if (cur) cur.amount += a.amount;
      else totals.set(k, { ...a });
    }
    for (const [, v] of totals) {
      const before = this.heat[v.y][v.x];
      const after = Math.min(this.config.maxHeat, before + v.amount);
      this.heat[v.y][v.x] = after;
      if (before < this.config.spreadThreshold && after >= this.config.spreadThreshold) {
        ignited.push({ x: v.x, y: v.y });
      }
      if (before < this.config.maxHeat && after >= this.config.maxHeat) {
        reachedMax.push({ x: v.x, y: v.y });
      }
    }

    // Decay pass.
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.heat[y][x] > 0) {
          this.heat[y][x] = Math.max(0, this.heat[y][x] - this.config.decay * dt);
        }
      }
    }

    return { ignited, reachedMax };
  }

  /** Total heat across all corridors (for scoring/UI). */
  totalHeat(): number {
    let sum = 0;
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) sum += this.heat[y][x];
    return sum;
  }

  /** Heat at a cell, clamped to [0,1]. */
  heatAt(x: number, y: number): number {
    return this.getHeat(x, y);
  }
}

/** Corridor cells of a maze grid, row-major. */
export function corridorCells(grid: number[][]): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < grid.length; y++)
    for (let x = 0; x < grid[y].length; x++)
      if (grid[y][x] === 0) out.push({ x, y });
  return out;
}
