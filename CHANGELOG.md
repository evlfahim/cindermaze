# Changelog

All notable changes to this project are documented here.

## [0.1.0] - 2026-12-05

### Added
- Seeded procedural maze generation (mulberry32 PRNG, daily seed from date, shareable `?seed=` URL)
- Ember ignition/spread simulation over the grid with heat decay
- Heat zones that block or slow movement, forcing rerouting
- Game state machine (idle, playing, won, lost) with heat-exposure scoring
- Daily challenge mode with deterministic layout and best-time tracking (localStorage)
- Canvas renderer for maze, embers, and player
- Keyboard (arrows/WASD) and touch swipe controls
- Reduced-motion mode and keyboard-only accessibility pass
- Pure TypeScript core (`src/core`) exported as an npm package (`cindermaze`) with ESM + `.d.ts` types
- Vitest unit test suite
