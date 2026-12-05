# CinderMaze

> A browser maze where embers ignite corridors and force rerouting, turning heat into the core mechanic instead of a decoration.

Task: CinderMaze: browser maze where embers ignite paths and force rerouting; better than generic mazes by making heat the mechanic and adding daily seeds #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Generic static mazes with no dynamic state
- Daily-puzzle sites with no physical/heat logic
- Heat-map visualizations that are not playable

## Features
- Seeded procedural maze generation (daily seed, shareable URL)
- Ember particles that ignite adjacent corridors over time
- Heat zones that block or slow movement, forcing rerouting
- Player path scoring based on heat exposure
- Daily challenge mode with deterministic layout and best-time tracking
- Replay/share via seed URL
- Accessible keyboard controls and reduced-motion mode

## Stack
TypeScript + Vite + vanilla DOM/Canvas, no paid services; core logic in src/core (pure TS, no DOM), UI in src/ui

## Becoming a plugin
Expose src/core as a pure TypeScript module (maze gen, ember simulation, scoring) with a small API; wrap as an npm package or a Web Component (<cinder-maze>) so other sites/tools can embed it without the game UI

## Steps
- [x] 1. Scaffold project: npm init, install typescript, vite, vitest; run vitest --run to confirm test runner works
- [x] 2. Create src/core/maze.ts: seeded PRNG (mulberry32) and maze generator; add unit tests for determinism and solvability
- [x] 3. Create src/core/embers.ts: ember ignition/spread simulation over the grid; add unit tests for spread order and heat decay
- [x] 4. Create src/core/game.ts: game state machine (idle, playing, won, lost) and scoring; add unit tests for state transitions
- [x] 5. Build src/ui/canvas.ts: render maze, embers, and player on canvas from core state
- [x] 6. Add src/ui/input.ts: keyboard/touch controls feeding core actions
- [x] 7. Wire src/main.ts: load daily seed from URL or date, instantiate core, run game loop
- [x] 8. Add daily seed mode: deterministic seed from date, show seed in UI, allow custom seed override
- [x] 9. Add scoring/best-time persistence via localStorage; add test for score calculation
- [x] 10. Add reduced-motion and keyboard-only accessibility pass; verify with manual checklist
- [x] 11. Add build and preview scripts; run npm run build and npm run preview to verify
- [x] 12. Write README.md: how to run locally, how to play, how to turn core into a plugin (npm package / Web Component), and how to add new seeds
- [x] 13. Make heat affect movement in Game.move() (slow/block hot corridors) and add tests
- [x] 14. Move ember spawning into core Game so the pure module produces a populated EmberField out of the box
- [x] 15. Fix reset so a fresh EmberField is re-seeded/spawned consistently
- [x] 16. Add real package.json exports/files/types and a working npm pack for the core plugin
