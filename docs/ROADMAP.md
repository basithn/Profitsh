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
- [x] Roadmap mindmap (`docs/roadmap-mindmap.html`): features grouped by phase and theme; update its `DATA` object when this file changes

## Phase 3 — Candidate features (unprioritised; see `claude/fish-shop-features-brainstorm-kp2xuv` branch for ideas)
- [ ] Data export/backup (CSV / share sheet)
- [ ] Customer credit (udhaar) tracking
- [ ] Multiple price tiers (retail / wholesale)
- [ ] Daily summary & low-stock / expiry notifications
- [ ] Localisation

> Move items between phases, add acceptance notes, and tick them off as work lands.
