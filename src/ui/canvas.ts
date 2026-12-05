// Canvas renderer for CinderMaze. Draws maze, embers, and player from core state.
// DOM-dependent; core logic stays pure.

import { Game } from '../core/game';

export interface RenderOptions {
  /** Pixels per grid cell; computed from canvas size if omitted. */
  cellSize?: number;
  /** Seconds since game start, used for ember flicker animation. */
  time?: number;
  /** Reduced motion: static embers, no flicker. */
  reducedMotion?: boolean;
}

/** Map heat [0,1] to an rgba color string (cool -> hot). */
export function heatColor(heat: number, alpha = 1): string {
  const h = Math.max(0, Math.min(1, heat));
  // cool: transparent; mid: deep orange; hot: bright yellow-white
  const r = Math.round(255);
  const g = Math.round(60 + 160 * h);
  const b = Math.round(20 + 60 * h * h);
  const a = (0.15 + 0.75 * h) * alpha;
  return `rgba(${r},${g},${b},${a.toFixed(3)})`;
}

export class CanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
  }

  /** Size the canvas backing store to its CSS size * devicePixelRatio. */
  resize(): void {
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** Compute a cell size that fits the maze in the canvas. */
  cellSizeFor(game: Game): number {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const cols = game.maze.grid[0].length;
    const rows = game.maze.grid.length;
    return Math.min(w / cols, h / rows);
  }

  render(game: Game, opts: RenderOptions = {}): void {
    const ctx = this.ctx;
    const rect = this.canvas.getBoundingClientRect();
    const W = Math.max(1, rect.width);
    const H = Math.max(1, rect.height);
    const grid = game.maze.grid;
    const rows = grid.length;
    const cols = grid[0].length;
    const cell = opts.cellSize ?? this.cellSizeFor(game);
    const ox = (W - cols * cell) / 2;
    const oy = (H - rows * cell) / 2;

    // Background
    ctx.fillStyle = '#14100e';
    ctx.fillRect(0, 0, W, H);

    // Corridors + heat overlay
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const px = ox + x * cell;
        const py = oy + y * cell;
        if (grid[y][x] === 1) {
          ctx.fillStyle = '#241a14';
          ctx.fillRect(px, py, cell, cell);
          continue;
        }
        // corridor base
        ctx.fillStyle = '#2e211a';
        ctx.fillRect(px, py, cell, cell);
        const heat = game.embers.getHeat(x, y);
        if (heat > 0.01) {
          let flicker = 1;
          if (!opts.reducedMotion && heat > 0.05) {
            const t = (opts.time ?? 0) * 6 + x * 1.7 + y * 2.3;
            flicker = 0.9 + 0.1 * Math.sin(t);
          }
          ctx.globalAlpha = flicker;
          ctx.fillStyle = heatColor(heat);
          ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
          ctx.globalAlpha = 1;
        }
      }
    }

    // Start / end markers
    const drawMarker = (x: number, y: number, color: string, label: string) => {
      const cx = ox + (x + 0.5) * cell;
      const cy = oy + (y + 0.5) * cell;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.28, 0, Math.PI * 2);
      ctx.fill();
      if (cell >= 14) {
        ctx.fillStyle = '#14100e';
        ctx.font = `bold ${Math.floor(cell * 0.32)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, cx, cy + 0.5);
      }
    };
    drawMarker(game.maze.start.x, game.maze.start.y, '#4ade80', 'S');
    drawMarker(game.maze.end.x, game.maze.end.y, '#facc15', 'E');

    // Player
    const p = game.getPlayer();
    const px = ox + (p.x + 0.5) * cell;
    const py = oy + (p.y + 0.5) * cell;
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1, cell * 0.08);
    ctx.beginPath();
    ctx.arc(px, py, cell * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Status banner
    const status = game.getStatus();
    if (status === 'won' || status === 'lost') {
      ctx.fillStyle = status === 'won' ? 'rgba(74,222,128,0.92)' : 'rgba(248,113,113,0.92)';
      const bw = Math.min(W * 0.7, 320);
      const bh = Math.max(28, cell * 1.4);
      const bx = (W - bw) / 2;
      const by = oy + 6;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 8);
      ctx.fill();
      ctx.fillStyle = '#14100e';
      ctx.font = `bold ${Math.floor(bh * 0.45)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(status === 'won' ? 'Maze cleared!' : 'Overheated!', W / 2, by + bh / 2 + 1);
    }
  }
}
