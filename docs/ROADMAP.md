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

## Phase 3 — Candidate features (unprioritised; see `claude/fish-shop-features-brainstorm-kp2xuv` branch for ideas)
- [ ] Data export/backup (CSV / share sheet)
- [ ] Customer credit (udhaar) tracking
- [ ] Multiple price tiers (retail / wholesale)
- [ ] Daily summary & low-stock / expiry notifications
- [ ] Localisation

## Product roadmap stock-take (vs `Profitsh-Roadmap.xlsx`) — as of 2026-12-01

The product roadmap workbook (44 features, Phases 0–4) is the longer-term plan; the phases above are the engineering tracker. Development is complete **through the v1.0 ledger and project foundations** (Phase 1 and 2 above). Against the workbook, **0 of 44 features are Done and 3 are In progress**.

| Workbook phase | Features | Done | Notes |
|---|---|---|---|
| Phase 0 — Discover | 0 | — | Research (interviews, prototypes); no code. Not started. |
| Phase 1 — Usable at the counter | 13 | 0 | F07 undo partial (undo exists; no last-5 view/edit). Tamil UI, photo grid, weight chips, secret floor price (v1 shows cost openly), rate card, end-of-day reconcile, backup all unstarted. |
| Phase 2 — Money in, money out | 9 | 0 | F25 partial (in-app "Sell first" banner, no push alert); F28 partial (waste reason stored, no icon picker). Payment mode, credit book, UPI QR, tally unstarted. |
| Phase 3 — Counter flow and speed | 9 | 0 | Unstarted. |
| Phase 4 — Grow and plan | 13 | 0 | Unstarted. F32 price history has data (raw cost/kg per batch) but no view. |

Verified at stock-take: `npx tsc --noEmit`, `npm test` (3 passing) and `npm run lint` all pass.

**Next up (by workbook score, Phase 1 first):** F02 weight chips, F07 last-5 undo/edit, F44 big targets + confirm feedback, F43 fish list with Tamil names, F42 Tamil-first UI.

- [~] F07 Last 5 sales with undo / edit (undo done; edit and last-5 view remaining)
- [~] F25 "Sell today" alert at opening (in-app banner done; push alert remaining)
- [~] F28 Waste reasons with icons (reason stored; picker remaining)

> Move items between phases, add acceptance notes, and tick them off as work lands.
