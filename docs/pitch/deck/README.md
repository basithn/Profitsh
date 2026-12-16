# Owner pitch deck

A 13-slide deck for fish shop owners: the problem, an owner's day in the app (Buy, Stock, Sell, price check, Accounts), three slides of profit and loss from `docs/pitch/scenarios/` (branch `claude/pitch-scenarios`), backup and Tamil, and how to start the pilot.

- `project/`: the slides as published (Claude Slides format: `deck.json`, `deck.css`, one HTML file per slide, speaker notes in `<aside>`). Images point at uploaded copies (`/_blob/...`); `shots/assets.txt` maps each one to its PNG here.
- `shots/`: the 13 phone screenshots used in the deck.
- `harness/`: how the screenshots were made.

## Screenshots

Taken from v1.1.1 (`claude/pilot-ready-v1-1`, credit removed) with the made-up "sample shop" books from `src/lib/demo.ts` on `claude/demo-sample-data`, loaded as ordinary books (no demo banner). Target margin set to 20% for every shot. Clock fixed at 16 Dec 2026, 1:30 PM (Buy, Stock, Sell) and 9:15 PM (Accounts), Asia/Kolkata. The slides label them "Sample shop, made-up numbers".

There is no Android emulator in the build environment, so the app ran as a web build (react-native-web, `npx expo export --platform web`) in headless Chromium at 390 px wide, 3x scale. Small visual differences from a real phone are possible (fonts, shadows). Not captured: the Android share sheet for backup, the file picker for restore, the APK install screens, and Tamil beyond the Sell screen.

Steps, in a throwaway copy of the repo (not this branch):

1. `npm ci`, then `npm install react-native-web@~0.21.4 react-dom@19.3.0 @expo/metro-runtime@~58.0.17`.
2. Apply `harness/store-web.patch.txt` so the month files live in `localStorage` on web (screenshot copy only, not for the app).
3. Copy `src/lib/demo.ts` from `claude/demo-sample-data`; `npx expo export --platform web --output-dir dist`; serve `dist` on port 8081.
4. Bundle `harness/tool.ts.txt` (rename to `.ts`) with esbuild; `TZ=Asia/Kolkata node tool.cjs demo <ISO time>` writes the sample books as month files.
5. `node shoot.mjs`, `node price.mjs`, `node backup.mjs` (Playwright + `@sparticuz/chromium`) take tall captures; phone-size crops keep the app header and tab bar.

## Numbers

Profit and loss slides use only figures from `docs/pitch/scenarios/README.md` (worked out with the app's own code, illustrative prices). The deck avoids features the app does not have yet: fixed monthly costs, break-even that includes shop costs, opening cash in the drawer.
