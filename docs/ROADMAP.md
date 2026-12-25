# Roadmap — Fish Shop Ledger

The single source of truth for what to build next. Development is driven by this document: pick work from here, and update it as part of every change.

**Status legend:** `[x]` done · `[~]` in progress · `[ ]` planned

## Phase 1 — Core ledger (v1.0) ✅
- [x] Buy: record harbor trips (variety, kg, cost/kg, shelf life) with shared trip costs → landed cost/kg
- [x] Stock: cold-room inventory by variety/batch, freshness badges, "sell first" alert, write-off
- [x] Sell: FIFO deduction (oldest expiry first), live margin, price for target margin, undo
- [x] Profit: weekly (Mon–Sun) sales, cost, wastage, net profit, margin per variety, stock movement ledger
- [x] Offline-first persistence (AsyncStorage)
- [x] Unit tests for business logic (`__tests__/logic.test.ts`)
- [x] CI: Android APK build workflow (`.github/workflows/Build.yml`)
- [x] Unified UI across tabs; Sell pricing info as chips

## Phase 2 — Project foundations
- [x] Folder structure: `src/lib`, `src/state`, `src/components`, `src/screens`, `docs/`
- [x] Roadmap-driven workflow documented in `CLAUDE.md`
- [x] Lint setup (`npm run lint`, eslint-config-expo flat config) and added to CI
- [x] Lint + typecheck + tests run in CI (`CI.yml`) and before the APK build (`Build.yml`)
- [x] Manual test cases in `testcases/` by screen and by function, with traceability, known issues, Excel sheet and a checker (`npm run testcases`)
- [x] Emulator run of the readiness-review fix cases (Abdul, 21 Dec 2026): `Emulator.yml` (run by hand) builds the APK, installs it on an Android emulator and checks UI-NAV-005, UI-ACC-017/018, DATA-STO-013, UI-DEMO-004/005 and part of NFR-REL-002, plus the UI-NAV-007 tab bar position (`.github/emulator/`). All cases passed on 21 Dec 2026, including UI-NAV-007 after the tab bar fix

## Phase 2.5 — Pilot-ready (v1.1) ✅ — see [`PILOT-ANALYSIS.md`](PILOT-ANALYSIS.md) and [`OWNER-GUIDE.md`](OWNER-GUIDE.md)
- [x] Safe storage: monthly JSON files via expo-file-system (no AsyncStorage 6 MB / 2 MB-row limit), atomic writes, save-error banner, v1.0 data migrated
- [x] Backup to a shared file + restore from file; 7-day backup reminder
- [x] Sell: opens first; weight chips; sell by amount; cleaning charge; Cash / UPI
- [x] Cost hidden by default (colour price check), "Show cost" toggle
- [x] Credit removed after Abdul's review (16 Dec 2026): fish shops are paid on the spot by cash or UPI; old test-build credit sales load as cash
- [x] Accounts: Day / Week, shop expenses, money in by mode, cash-in-drawer figure
- [x] Write-off any time with reasons (F28 reasons; icon picker not done)
- [x] Buy: lot-total price, common fish chips with shelf-life defaults
- [x] Tamil UI (draft, needs native check) + Tamil fish names; bigger touch targets
- [x] Tests for all new logic (`__tests__/pilot.test.ts`)
- [x] Demo shop "Selvam Fish Stall" (invented name and figures) for pitches and owner demos: Accounts → Try a sample shop → Open Selvam Fish Stall (card headed as a sample so it isn't read as the owner's shop name); the app labels it only by its shop name, with a Back to my books button. 3 weeks of made-up Cash/UPI sales, purchases, cleaning, wastage and daily expenses for the pitch-scenario shop (same fish, prices and costs; 20% target margin) (`src/lib/demo.ts`), held in memory only so the owner's files are never touched; web preview opens it with `?demo=1` (`__tests__/demo.test.ts`)
- [x] Data safety fixes from the production readiness review (19 Dec 2026): restore after a load error saves the restored books and keeps the unreadable files in `profitsh-data-unreadable-<time>/` (RV-F1); backups and saved books with broken records are refused instead of crashing the app, and each tab has an error screen with Try again / Restore (RV-F2); the Stock backup reminder never offers the sample shop (RV-F4) (`src/state/books.ts`, `__tests__/datasafety.test.ts`)
- [x] Header and tab bar keep clear of the phone's status and navigation bars (RV-F6, 21 Dec 2026): `react-native-safe-area-context`; before, the tab bar sat behind the navigation buttons and tapping Accounts could open Recents. Checked on an Android 14 emulator with 3-button navigation; gesture navigation and notch phones still to try

## Phase 2.6 — Google Play ready (v1.2) — see [`PLAY-STORE.md`](PLAY-STORE.md)
- [x] Profitsh logo (fish whose rising profit line ends in a back fin; changed from an arrow on 22 Dec 2026), adaptive + themed launcher icons, app name "Profitsh"
- [x] Play graphics: 512 icon, 1024×500 feature graphic (`store/`); logo source in `assets/brand/`
- [x] Store listing text in English and Tamil; privacy policy (`docs/PRIVACY.md`); Data safety / content answers
- [x] Upload-key signing plugin + `Play.yml` AAB workflow (checks signature and targetSdk ≥ 36); sideload APKs keep the debug key
- [x] Removed unused permissions (draw over apps, legacy storage)
- [x] Splash and welcome screen (Abdul, 23 Dec 2026; v1.2.3, versionCode 7): the phone's own splash shows the back-fin logo on brand teal (`expo-splash-screen`, app.json), then a welcome screen with the logo, the app name and a greeting in the owner's language (`src/components/Welcome.tsx`). It stays at least 1.2 s and until the books load (6 s at most), a tap closes it, and it shows once per app open. Wording approved by Abdul (24 Dec 2026). Logo and text sit as one block in the middle between the status and navigation bars, after the logo starts where the phone's splash had it (Abdul saw the first draft sit low, 24 Dec 2026). Timing rule in `src/lib/welcome.ts` (`__tests__/welcome.test.ts`)
- [~] Sign-up with mobile number + SMS code, then the phone's screen lock on every open (Abdul, 24 Dec 2026; v1.2.4, versionCode 8, branch `claude/login-lock`): Firebase phone auth linked to the cloud copy's anonymous user, reCAPTCHA in a web view, `expo-local-authentication` with the phone's PIN as fallback, relock after 5 minutes away, a sent code is remembered if the app is closed before it is typed (no second SMS, 25 Dec 2026), reminder when the phone has no screen lock, Later when the code can't be sent; skipped in builds without Firebase config. Design, costs and setup: [`LOGIN.md`](LOGIN.md). Code, unit tests (`__tests__/account.test.ts`) and emulator steps done. Open: Firebase Blaze + Phone provider setup (Abdul), real-phone check, in-app account deletion and privacy / Data safety updates before Play
- [ ] Owner: developer account, upload key + secrets, screenshots, closed test (12 testers × 14 days), submit

## Phase 3 — Candidate features (unprioritised; see `claude/fish-shop-features-brainstorm-kp2xuv` branch for ideas)
- [x] Data export/backup (share sheet) — v1.1; CSV export still open
- [ ] ~~Customer credit (udhaar) tracking~~ — dropped: not used in fish shops (Abdul, 16 Dec 2026)
- [ ] Multiple price tiers (retail / wholesale)
- [~] Daily summary & low-stock / expiry notifications — daily summary done in v1.1; notifications open
- [~] Localisation — Tamil in v1.1; more languages open
- [~] Cloud copy to Firebase Realtime Database (Abdul, 17 Dec 2026): one way phone → Firebase, phone files stay the source of truth; anonymous auth + per-phone `shops/{uid}` rules; Sample shop never sent; off in builds without config. Setup: [`FIREBASE-SETUP.md`](FIREBASE-SETUP.md). Code, tests and APK build done; on-device check with a real Firebase project still open. Privacy (18 Dec 2026): policy covers the cloud copy with contact abdulbasithn2@gmail.com, the Cloud copy card says what is sent, and the database rules check the shape and size of every record. Still open for a public release: in-app opt-in, App Check, encryption choice.

## Product roadmap stock-take (vs `Profitsh-Roadmap.xlsx`) — as of 2026-12-01

The product roadmap workbook (44 features, Phases 0–4) is the longer-term plan; the phases above are the engineering tracker. Development is complete **through the v1.0 ledger and project foundations** (Phase 1 and 2 above). Against the workbook, **0 of 44 features are Done and 3 are In progress**.

| Workbook phase | Features | Done | Notes |
|---|---|---|---|
| Phase 0 — Discover | 0 | — | Research (interviews, prototypes); no code. Not started. |
| Phase 1 — Usable at the counter | 13 | 0 | F07 undo partial (undo exists; no last-5 view/edit). Tamil UI, photo grid, weight chips, secret floor price (v1 shows cost openly), rate card, end-of-day reconcile, backup all unstarted. |
| Phase 2 — Money in, money out | 9 | 0 | F25 partial (in-app "Sell first" banner, no push alert); F28 partial (waste reason stored, no icon picker). Payment mode, UPI QR, tally unstarted; credit book dropped. |
| Phase 3 — Counter flow and speed | 9 | 0 | Unstarted. |
| Phase 4 — Grow and plan | 13 | 0 | Unstarted. F32 price history has data (raw cost/kg per batch) but no view. |

Verified at stock-take: `npx tsc --noEmit`, `npm test` (3 passing) and `npm run lint` all pass.

**Next up (by workbook score, Phase 1 first):** F02 weight chips, F07 last-5 undo/edit, F44 big targets + confirm feedback, F43 fish list with Tamil names, F42 Tamil-first UI.

- [~] F07 Last 5 sales with undo / edit (undo done; edit and last-5 view remaining)
- [~] F25 "Sell today" alert at opening (in-app banner done; push alert remaining)
- [~] F28 Waste reasons with icons (reason stored; picker remaining)

> Move items between phases, add acceptance notes, and tick them off as work lands.
