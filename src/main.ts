// CinderMaze entry point: wire core + UI + game loop.

import { generateMaze, mulberry32, hashSeed } from './core/maze';
import { Game } from './core/game';
import { resolveSeed, isDailySeed } from './core/seed';
import { loadBest, saveBest } from './core/storage';
import { CanvasRenderer } from './ui/canvas';
import { InputController } from './ui/input';

const COLS = 15;
const ROWS = 11;
const EMBER_COUNT = 4;

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`missing #${id}`);
  return node as T;
}

function init(): void {
  const canvas = el<HTMLCanvasElement>('game');
  const seedLabel = el<HTMLParagraphElement>('seed-label');
  const hudTime = el<HTMLSpanElement>('hud-time');
  const hudExposure = el<HTMLSpanElement>('hud-exposure');
  const hudScore = el<HTMLSpanElement>('hud-score');
  const statusEl = el<HTMLParagraphElement>('status');
  const hudBest = el<HTMLSpanElement>('hud-best');

  const seed = resolveSeed(window.location.href);
  const daily = isDailySeed(seed);
  seedLabel.textContent = `seed: ${seed}${daily ? ' (daily)' : ''}`;

  const seedForm = el<HTMLFormElement>('seed-form');
  const seedInput = el<HTMLInputElement>('seed-input');
  const dailyBtn = el<HTMLButtonElement>('seed-daily');
  seedInput.value = daily ? '' : seed;
  dailyBtn.disabled = daily;
  seedForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = seedInput.value.trim();
    const url = new URL(window.location.href);
    if (v) url.searchParams.set('seed', v); else url.searchParams.delete('seed');
    window.location.href = url.toString();
  });
  dailyBtn.addEventListener('click', () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('seed');
    window.location.href = url.toString();
  });

  const maze = generateMaze(seed, COLS, ROWS);
  const game = new Game(maze);
  const renderer = new CanvasRenderer(canvas);
  const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let reducedMotion = motionQuery?.matches ?? false;
  const onMotionChange = (e: MediaQueryListEvent) => { reducedMotion = e.matches; };
  motionQuery?.addEventListener?.('change', onMotionChange);

  const rng = mulberry32(hashSeed(`${seed}:embers`));
  let embersSpawned = false;
  let bestSavedFor = false;

  let best = loadBest(window.localStorage, seed);

  const spawnEmbers = () => {
    if (embersSpawned) return;
    embersSpawned = true;
    game.embers.spawnEmbers(rng, EMBER_COUNT);
  };

  const input = new InputController(window, {
    move: (dx, dy) => {
      if (game.getStatus() === 'idle') {
        game.start();
        spawnEmbers();
      }
      game.move(dx, dy);
    },
    start: () => {
      if (game.getStatus() === 'idle') {
        game.start();
        spawnEmbers();
      }
    },
    reset: () => {
      game.reset();
      embersSpawned = false;
      bestSavedFor = false;
      canvas.focus();
    },
  });
  input.attach();

  const updateHud = () => {
    const snap = game.snapshot();
    if (snap.status === 'won' && !bestSavedFor) {
      bestSavedFor = true;
      best = saveBest(window.localStorage, seed, { time: snap.time, score: snap.score, steps: snap.steps });
    }
    hudBest.textContent = best ? `best ${best.time.toFixed(1)}s · ${best.score}` : '';
    hudTime.textContent = `${snap.time.toFixed(1)}s`;
    hudExposure.textContent = `${Math.round(snap.exposure * 100)}%`;
    hudScore.textContent = snap.status === 'won' ? `score ${snap.score}` : '';
    const status = game.getStatus();
    statusEl.textContent =
      status === 'idle' ? 'Press Enter to start'
      : status === 'playing' ? 'Find the exit — avoid the heat'
      : status === 'won' ? `Cleared in ${snap.time.toFixed(1)}s · ${snap.steps} steps · score ${snap.score}`
      : 'Overheated — press R to retry';
  };

  const resize = () => renderer.resize();
  window.addEventListener('resize', resize);
  resize();

  let last = performance.now();
  const frame = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    game.update(dt);
    renderer.render(game, { time: game.getTime(), reducedMotion });
    updateHud();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  canvas.focus();
}

init();
