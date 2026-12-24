# Gaming Hub // Retro CRT Arcade

A collection of **9 classic arcade and puzzle cabinets** built with React, TypeScript, and Vite — styled as a crisp phosphor **retro CRT arcade** with toggleable scanlines, Web Audio chiptune sound effects, local stats, and achievements.

🎮 **Live Demo:** [https://gaming-hub-mu.vercel.app](https://gaming-hub-mu.vercel.app)

## Arcade Cabinets

- **Tetris** — 7-bag randomizer, SRS wall kicks, hold piece, 3-piece NEXT preview, ghost piece, combo bonuses, line-clear SFX, and screen shake.
- **Snake** — Smooth HTML5 Canvas CRT renderer, input direction buffering, optional wrap-around walls, glowing food, and golden bonus fruit (+3 pts).
- **Wordle** — English, French (Français), and Spanish (Español) dictionaries, language-specific keyboards, daily mode, guess distribution histogram, and retro SFX.
- **Sudoku** — 6×6 & 9×9 grids, difficulty levels, pencil notes, hints, undo/redo, conflict highlighting, save/load, and shareable seed URLs.
- **Minesweeper** — Beginner, Intermediate, Expert, and custom boards (up to 50×50), first-click safety, chord clicking, flag mode, and long-press mobile controls.
- **2048** — 5 phosphor/accent themes, undo history (up to 100 moves), AI move hints, smooth animations, and keep-playing mode.
- **Nonogram** — 5×5, 10×10, and 15×15 grids, curated named pixel-art puzzles, clue auto-strikethrough, hints, fill/mark modes, touch drag-to-fill, undo, and best-time tracking.
- **Breakout** — HTML5 Canvas brick breaker with angle-based paddle deflection, phosphor particle bursts, multi-hit levels, lives, and mouse/touch/keyboard controls.
- **Simon Says** — 4-pad audio memory cabinet powered by Web Audio chiptune tones, ramping playback speed, optional strict mode, and keyboard/touch pads.

## Hub Features

- **Retro CRT Presentation** — Fine scanlines & phosphor vignette with a global `CRT ON/OFF` toggle.
- **Chiptune Web Audio Engine** — Synthesized per-game sound effects with mute toggle and volume control (no external audio assets).
- **Lobby Telemetry & Filters** — Total rounds, wins, best streak, Continue Playing shortcut, and category filters (`ALL`, `REFLEX`, `PUZZLE`, `WORD`).
- **Trophy Cabinet** — 10 unlockable arcade achievements tracked in `localStorage`.
- **Full Backup Export/Import** — Export and restore all stats, high scores, and preferences as JSON.

## Setup

```powershell
npm install
npm run dev
```

- `npm run dev` — start the Vite dev server
- `npm run build` — build for production
- `npm run test` — run unit tests (Vitest)
- `npm run test:e2e` — run end-to-end tests (Playwright)
- `npm run lint` — run ESLint

## Tech Stack

- **React 18** + **TypeScript** + **Vite 5**
- **React Router 7**
- **Vitest** + **Testing Library** + **Playwright**
