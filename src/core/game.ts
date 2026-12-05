// Game state machine and scoring. Pure TypeScript, no DOM.

import { Maze, solveMaze, hashSeed, mulberry32 } from './maze.js';
import { EmberField, EmberConfig } from './embers.js';

export type GameStatus = 'idle' | 'playing' | 'won' | 'lost';

export interface GameConfig {
  /** Heat exposure at which the player is lost. */
  maxExposure: number;
  /** Exposure gained per second while standing in a hot cell (scaled by heat). */
  exposureRate: number;
  /** Exposure lost per second while in a cool cell. */
  exposureDecay: number;
  /** Heat above which a cell counts as "hot" for exposure. */
  hotThreshold: number;
  /** Heat at/above which a corridor is blocked to movement. */
  blockHeat: number;
  /** Heat at/above which a move is allowed but costs extra time. */
  slowHeat: number;
  /** Extra seconds added to the clock for a move into a slow cell. */
  slowTime: number;
}

export const DEFAULT_GAME_CONFIG: GameConfig = {
  maxExposure: 1.0,
  exposureRate: 0.55,
  exposureDecay: 0.25,
  hotThreshold: 0.3,
  blockHeat: 0.85,
  slowHeat: 0.45,
  slowTime: 0.35,
};

export interface GameOptions {
  /** Seed used to deterministically spawn embers. If omitted, no embers are spawned. */
  seed?: string;
  /** Number of embers to spawn. Defaults to 4. */
  emberCount?: number;
}

export interface GameSnapshot {
  status: GameStatus;
  player: { x: number; y: number };
  time: number;
  exposure: number;
  steps: number;
  heatExposure: number; // cumulative heat absorbed
  score: number;
  pathLength: number;
  optimalLength: number;
}

export class Game {
  readonly maze: Maze;
  embers: EmberField;
  private config: GameConfig;
  private emberConfig: Partial<EmberConfig>;
  private status: GameStatus = 'idle';
  private player: { x: number; y: number };
  private time = 0;
  private exposure = 0;
  private steps = 0;
  private heatExposure = 0;
  private readonly optimalLength: number;
  private readonly emberSeed?: string;
  private readonly emberCount: number;

  constructor(maze: Maze, emberConfig: Partial<EmberConfig> = {}, gameConfig: Partial<GameConfig> = {}, options: GameOptions = {}) {
    this.maze = maze;
    this.emberConfig = emberConfig;
    this.emberSeed = options.seed;
    this.emberCount = options.emberCount ?? 4;
    this.embers = new EmberField(maze.grid, emberConfig);
    this.config = { ...DEFAULT_GAME_CONFIG, ...gameConfig };
    this.player = { ...maze.start };
    const path = solveMaze(maze);
    this.optimalLength = path ? path.length - 1 : 0;
    this.spawnEmbers();
  }

  /** (Re)spawn embers deterministically from the configured seed. Idempotent: clears heat first. */
  spawnEmbers(): void {
    if (this.emberSeed === undefined) return;
    this.embers.clear();
    const rng = mulberry32(hashSeed(`${this.emberSeed}:embers`));
    this.embers.spawnEmbers(rng, this.emberCount);
  }

  getStatus(): GameStatus { return this.status; }
  getPlayer(): { x: number; y: number } { return { ...this.player }; }
  getTime(): number { return this.time; }
  getExposure(): number { return this.exposure; }
  getSteps(): number { return this.steps; }
  getHeatExposure(): number { return this.heatExposure; }

  start(): void {
    if (this.status === 'idle') this.status = 'playing';
  }

  reset(): void {
    this.embers = new EmberField(this.maze.grid, this.emberConfig);
    this.spawnEmbers();
    this.status = 'idle';
    this.player = { ...this.maze.start };
    this.time = 0;
    this.exposure = 0;
    this.steps = 0;
    this.heatExposure = 0;
  }

  /** Attempt a move. Returns true if the move was applied. */
  move(dx: number, dy: number): boolean {
    if (this.status !== 'playing') return false;
    const nx = this.player.x + dx;
    const ny = this.player.y + dy;
    if (nx < 0 || ny < 0 || ny >= this.maze.grid.length || nx >= this.maze.grid[0].length) return false;
    if (this.maze.grid[ny][nx] !== 0) return false;
    const heat = this.embers.getHeat(nx, ny);
    if (heat >= this.config.blockHeat) return false;
    this.player = { x: nx, y: ny };
    this.steps++;
    if (heat >= this.config.slowHeat) this.time += this.config.slowTime;
    if (nx === this.maze.end.x && ny === this.maze.end.y) {
      this.status = 'won';
    }
    return true;
  }

  /** Advance the simulation by dt seconds. */
  update(dt: number): void {
    if (this.status !== 'playing') return;
    this.time += dt;
    this.embers.update(dt);
    const heat = this.embers.getHeat(this.player.x, this.player.y);
    if (heat >= this.config.hotThreshold) {
      this.exposure += this.config.exposureRate * heat * dt;
      this.heatExposure += heat * dt;
    } else {
      this.exposure = Math.max(0, this.exposure - this.config.exposureDecay * dt);
    }
    if (this.exposure >= this.config.maxExposure) {
      this.exposure = this.config.maxExposure;
      this.status = 'lost';
    }
  }

  /** Score: higher is better. Rewards short paths, low heat exposure, fast time. */
  score(): number {
    if (this.status !== 'won') return 0;
    const pathRatio = this.optimalLength > 0 ? this.optimalLength / Math.max(1, this.steps) : 1;
    const timePenalty = Math.min(0.5, this.time / 300);
    const heatPenalty = Math.min(0.5, this.heatExposure / 20);
    const raw = 1000 * Math.max(0, pathRatio) * (1 - timePenalty) * (1 - heatPenalty);
    return Math.round(raw);
  }

  snapshot(): GameSnapshot {
    return {
      status: this.status,
      player: { ...this.player },
      time: this.time,
      exposure: this.exposure,
      steps: this.steps,
      heatExposure: this.heatExposure,
      score: this.score(),
      pathLength: this.steps,
      optimalLength: this.optimalLength,
    };
  }
}
