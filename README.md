# Color Studio

Color Studio is a color picker and palette generator built with React, TypeScript, and Vite. It runs as a static web app and as a Tauri v2 desktop app.

## Features

- **Color picker** — interactive color wheel, saturation/brightness square, HSL sliders, and HEX input.
- **Harmony palettes** — complementary, split-complementary, analogous, triadic, tetradic, square, and monochromatic schemes.
- **Photo palettes** — extract dominant colors from an uploaded, dropped, or pasted image using k-means clustering in OKLab.
- **Palette tools** — copy HEX values, export palettes as CSS custom properties, save palettes locally, and generate random palettes.
- **Bilingual UI** — Russian and English interface with persistent language selection.
- **Desktop + web** — same UI works in the browser and in a Tauri desktop shell.

## Tech Stack

- React 19
- TypeScript
- Vite
- Tauri v2
- Vitest
- Plain CSS

## Getting Started

Requirements: Node.js 20.19+ (Node 22 recommended). Rust is only required for the Tauri desktop app.

```bash
npm install
npm run dev
```

The dev server starts at `http://localhost:1420`.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check and build the web app into `dist/` |
| `npm test` | Run unit tests |
| `npm run preview` | Preview the production build |
| `npm run tauri dev` | Run the Tauri desktop app in development mode |
| `npm run build:win` | Build the Windows NSIS installer |

## Project Structure

```text
src/
  App.tsx                 Main UI and application state
  components/             UI components (wheel, sliders, photo palette, icons)
  lib/                    Color, harmony, image, palette, and storage logic
  i18n/                   Russian/English translations and provider
src-tauri/                Tauri configuration and Rust backend
public/                   Static assets
```

## Notes

- Saved palettes are stored in browser `localStorage`.
- Clipboard support uses the Tauri clipboard plugin when available and falls back to browser APIs.
- Photo palette extraction runs locally in the browser/app; images are not uploaded to a server.
