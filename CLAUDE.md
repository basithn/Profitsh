# Fish Shop Ledger — Claude instructions

@AGENTS.md

## Roadmap-driven development

All development is driven by [`docs/ROADMAP.md`](docs/ROADMAP.md).

1. **Read the roadmap first** at the start of every task. Work should map to a roadmap item.
2. **No roadmap item, no work.** If the request isn't on the roadmap, add it (with phase and acceptance notes) before implementing — or ask the user where it fits.
3. **Mark progress:** `[ ]` → `[~]` when starting, `[x]` when done and verified (typecheck, lint, tests pass).
4. **Update the roadmap in the same commit** as the code that changes an item's status. Update `README.md` if user-facing behavior changes.
5. Prefer completing the current phase before starting items in a later one, unless the user says otherwise.

## Project layout

```
App.tsx / index.ts     App shell and entry point
src/screens/           Tab screens (Sell, Stock, Buy, Accounts)
src/components/        Shared UI components and theme (ui.tsx)
src/state/             App state, file persistence (store.tsx), backup/share (backup.ts)
src/lib/               Pure business logic and types (logic, money, persist, i18n, fish) — no React imports
__tests__/             Jest tests for src/lib
docs/                  ROADMAP.md and other project docs
assets/                Icons and splash images (generated; logo source in assets/brand/)
scripts/               make_brand_assets.py renders the logo into all icons and store images;
                       testcases.js checks testcases/ and rebuilds its CSV and coverage
testcases/             Manual test cases by screen (ui/) and function (functional/, data/, ...)
plugins/               Expo config plugins (withPlaySigning: upload-key signing for Play)
store/                 Google Play icon and feature graphic
.github/workflows/     CI, sideload APK build (Build.yml), Play bundle build (Play.yml)
```

Keep business rules in `src/lib` (pure, unit-tested); screens only render and call into it.

## Definition of done
`npx tsc --noEmit`, `npm test` and `npm run lint`, roadmap updated, committed, and pushed to both synced branches per AGENTS.md.
