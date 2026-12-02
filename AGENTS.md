# AGENTS.md

Guidance for coding agents working in this repository.

## Project

Color Studio — a color picker/palette generator built with React 19, TypeScript, and Vite. Runs as a static web app and as a Tauri v2 desktop app.

## Commands

Run from the repository root:

- `npm run dev` — start Vite dev server at `http://localhost:1420`
- `npm run build` — type-check (`tsc`) and build production assets into `dist/`
- `npm test` — run Vitest unit tests
- `npm run preview` — preview the production build
- `npm run tauri dev` — run the Tauri desktop app (requires Rust/toolchain)
- `npm run build:win` — build Windows NSIS installer into `build/windows/`

Before finishing code changes, run at least `npx tsc --noEmit`, `npm test`, and `npm run build` when relevant.

## Structure

- `src/App.tsx` — main UI and application state
- `src/components/` — UI components (ColorWheel, SvSquare, Slider, PhotoPalette, Icons)
- `src/lib/color.ts` — HEX/RGB/HSL/HSV conversions, formatting, contrast
- `src/lib/harmonies.ts` — harmony generators
- `src/lib/image.ts` — image loading/downscaling and pixel sampling
- `src/lib/imagePalette.ts` — dominant color extraction (k-means in OKLab)
- `src/lib/savedPalettes.ts` — saved palette validation/normalization and harmony guards
- `src/lib/storage.ts` — safe `localStorage` helpers and ID generation
- `src/i18n/` — RU/EN translations and language provider
- `src/**/*.test.ts` — Vitest unit tests
- `src-tauri/` — Tauri config and Rust backend
- `PLAN.md` — implementation plan/history
- `audit/` — audit notes

## Conventions

- Keep changes consistent with existing TypeScript + React + plain CSS style.
- Prefer small, focused modules in `src/lib/` for logic; keep UI in components/App.
- Add/update Vitest tests for logic changes in `src/lib/`.
- Preserve RU/EN i18n: when adding user-facing text, update `src/i18n/translations.ts` and any tests that assert translation keys/counts.
- Saved palettes are persisted in `localStorage`; keep backward compatibility when changing stored shapes.
- The app is also deployed as a static web app; avoid Tauri-only assumptions in web UI paths. Clipboard has browser fallbacks.
- Tauri CSP is configured in `src-tauri/tauri.conf.json`; if adding new asset/data sources, update CSP deliberately.

## Environment notes

- Platform is Windows; shell commands run in PowerShell. Prefer PowerShell-compatible commands.
- Do not commit `node_modules/`, `dist/`, or generated build artifacts unless explicitly requested.
