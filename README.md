# Profitsh (Fish Shop Ledger)

Android app (Expo / React Native, TypeScript) for fish shop owners. Works offline; data stays on the phone. Optionally, the books are also copied one way to your own Firebase Realtime Database when the phone is online (see [docs/FIREBASE-SETUP.md](docs/FIREBASE-SETUP.md)).

## What it does
- **Opening** – the Profitsh logo on teal, then a short welcome in your language ("Welcome!" / "வாங்க!"). It closes by itself in about a second, or tap it to go straight to Sell.
- **Sign-up and lock** – the first time, sign up with your mobile number and the 6-digit code sent by SMS (builds with Firebase config only). After that, every open asks for the phone's own fingerprint, face or PIN; coming back within 5 minutes doesn't. A phone with no screen lock opens with a reminder to set one. Design and Firebase setup: [docs/LOGIN.md](docs/LOGIN.md).
- **Sell** (opens first) – tap fish, tap a weight or enter "₹ worth", cleaning charge, Cash / UPI. Price check shows as a colour so customers can't read your cost (toggle "Show cost"). Stock is deducted oldest-expiry-first (FIFO). Undo supported.
- **Stock** – cold-room inventory by fish and batch, freshness badges, "sell first" alert, write-off any time with a reason, backup reminder.
- **Buy** – record a harbor trip: fish, kg, price per kg or lot total, shelf life. Trip costs (transport, ice, labour) are shared across the fish by value, giving a true *landed cost* per kg.
- **Accounts** – Day or Week: net profit after fish cost, wastage and shop expenses; money in by Cash / UPI; cash that should be in the drawer; per-fish ledger. Backup / restore and settings (English / Tamil). **Try a sample shop** card (Selvam Fish Stall demo shop): opens 3 weeks of invented buying and selling for demos; the owner's books are kept aside and nothing done there is saved. The shop name and figures are made up.

Owner's guide: [`docs/OWNER-GUIDE.md`](docs/OWNER-GUIDE.md). Publishing on Google Play: [`docs/PLAY-STORE.md`](docs/PLAY-STORE.md) (Play bundle workflow, store listing, privacy policy in [`docs/PRIVACY.md`](docs/PRIVACY.md)). Pilot scope and analysis: [`docs/PILOT-ANALYSIS.md`](docs/PILOT-ANALYSIS.md).

## Run
```
npm install
npx expo start        # scan the QR code with Expo Go on your Android phone
```
## Build an installable APK
GitHub Actions → **Build Android APK** → Run workflow (or push to the default branch). The APK is in the run's `fish-shop-ledger-apk` artifact.
Or with EAS: `npx eas-cli@latest build -p android --profile preview`.
## Dev
`npm test` (business logic tests), `npm run typecheck`, `npm run lint`. Plan and status: `docs/ROADMAP.md`.
