# Contributing

Thanks for your interest in Color Studio.

## Development setup

Requirements: Node.js 20.19+ (Node 22 recommended).

```bash
npm install
npm run dev
```

## Checks

Before opening a pull request, run:

```bash
npm run typecheck
npm test
npm run build
```

## Pull requests

- Keep changes focused and small when possible.
- Add or update tests for logic changes in `src/lib/`.
- For UI changes, include a short description and screenshots/GIFs when helpful.
- If you change user-facing text, update both RU and EN translations in `src/i18n/translations.ts`.
