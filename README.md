# CinderMaze

A browser maze where embers ignite corridors and force rerouting — heat is the mechanic, not a decoration.

![Desktop screenshot](docs/screenshots/desktop.png)

![Mobile screenshot](docs/screenshots/mobile.png)

## Why it's better than the alternatives

| Approach | What it lacks | CinderMaze |
| --- | --- | --- |
| Generic static mazes | No dynamic state — corridors never change | Embers ignite corridors over time; the maze is never the same twice |
| Daily-puzzle sites | No physical/heat logic | Deterministic daily seed **plus** a heat simulation that blocks and slows movement |
| Heat-map visualizations | Not playable | A playable maze where heat is the core mechanic |

## Features

- Seeded procedural maze generation (daily seed, shareable URL)
- Ember particles that ignite adjacent corridors over time
- Heat zones that block or slow movement, forcing rerouting
- Player path scoring based on heat exposure
- Daily challenge mode with deterministic layout and best-time tracking
- Replay/share via seed URL
- Accessible keyboard controls and reduced-motion mode

## Install and run

```bash
npm install
npm run dev      # start the dev server (Vite)
npm run build    # type-check + production build into dist/
npm run preview  # serve the production build locally
```

Open the printed local URL in a browser. No paid services or accounts needed.

## How to play

- **Goal:** reach the exit corridor from the start before the maze is lost.
- **Controls:** Arrow keys / WASD to move, Enter/Space to start, R to reset. Touch swipe works on mobile.
- **Embers:** embers spawn in the maze and ignite adjacent corridors over time. Hot corridors slow or block movement, forcing reroutes.
- **Scoring:** your score reflects heat exposure — the less you travel through hot zones, the better. Best time/score per seed is saved in localStorage.
- **Daily challenge:** by default the maze is generated from today's date (deterministic). The seed is shown in the header; share the URL to share the maze.
- **Accessibility:** keyboard-only play is supported (skip link, focusable canvas, live status line). Reduced-motion mode disables flicker/transitions via `prefers-reduced-motion`.

## Tests

```bash
npm test         # vitest unit suite (core logic + UI helpers)
```

## Adding new seeds

Seeds are plain strings. Any string passed as `?seed=<value>` in the URL generates a deterministic maze (same seed → same maze, same embers).

- **Daily seed:** omit `?seed=` and the app uses today's date (`YYYY-MM-DD`).
- **Custom seed:** open `/?seed=my-seed` or type a seed into the seed box and press Apply.
- **Share:** copy the URL — it encodes the seed.
- **Programmatically:** `resolveSeed(url)` / `dateSeed(date)` from `src/core/seed.ts`.

## Turning the core into a plugin

All game logic lives in `src/core` as pure TypeScript with no DOM dependencies:

- `maze.ts` — `hashSeed`, `mulberry32`, `generateMaze(seed, cols, rows)`, `solveMaze`
- `embers.ts` — `EmberField`, `corridorCells`, `DEFAULT_EMBER_CONFIG`
- `game.ts` — `Game`, `GameConfig`, `GameSnapshot`, `DEFAULT_GAME_CONFIG`
- `seed.ts` — `dateSeed`, `seedFromUrl`, `resolveSeed`, `isDailySeed`
- `storage.ts` — `bestKey`, `loadBest`, `saveBest` (injected `StorageLike`, works in any environment)

### As an npm package

The core is published as a pure ESM package (`dist/core`, built by `npm run build:core`):

```bash
npm pack          # builds dist/core and produces cindermaze-<version>.tgz
npm install ./cindermaze-<version>.tgz
```

Consumers do:

```ts
import { generateMaze, Game, resolveSeed } from 'cindermaze';

const seed = resolveSeed(location.href);
const maze = generateMaze(seed);
const game = new Game(maze, {}, {}, { seed, emberCount: 4 });
```

The package ships `dist/core/*.js` (ESM) plus `.d.ts` types via the `exports` map; `main`/`types` point at the same entry. `Game` spawns embers deterministically from the seed out of the box.

### As a Web Component (`<cinder-maze>`)

Wrap the core in a small custom element:

```ts
class CinderMaze extends HTMLElement {
  constructor() {
    super();
    const seed = this.getAttribute('seed') ?? resolveSeed(location.href);
    const maze = generateMaze(seed);
    const game = new Game(maze, {}, {}, { seed, emberCount: 4 });
    // render maze/embers/player into this.shadowRoot canvas,
    // call game.update(dt) on a rAF loop, dispatch events on win/loss
  }
}
customElements.define('cinder-maze', CinderMaze);
```

Then embed anywhere: `<cinder-maze seed="my-seed"></cinder-maze>`.

## Project layout

```
src/core/   pure game logic (no DOM)
src/ui/     canvas renderer + input controller
src/main.ts entry point wiring core + UI
test/       vitest unit tests
```
