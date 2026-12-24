# Profitsh test cases

Manual and automated test cases for the Profitsh Android app, written from what the code does.
Every case is one block in a Markdown file. `npm run testcases` turns them into
[`testcases.csv`](testcases.csv) (open in Excel for a test cycle) and [`COVERAGE.md`](COVERAGE.md).

Written against branch `claude/pilot-ready-v1-1` at `fdb9911` (v1.2.0, versionCode 4). Cases for
features that live on other branches carry that branch in the **Build** column.

## Folders

| Folder | What it covers | ID prefix |
|---|---|---|
| [`ui/`](ui) | One file per screen: what the owner sees, taps and types | `UI-<SCREEN>` |
| [`functional/`](functional) | Business rules in `src/lib` (the app's "backend": cost, FIFO, stock, reports, money, language) | `FN-<AREA>` |
| [`data/`](data) | Storage on the phone, migration, backup and restore | `DATA-<AREA>` |
| [`sync/`](sync) | Firebase cloud copy (branch `claude/firebase-sync`) | `SYNC-<AREA>` |
| [`e2e/`](e2e) | Whole flows across screens: a shop day, a week, a phone change | `E2E-<FLOW>` |
| [`nonfunctional/`](nonfunctional) | Performance, reliability, accessibility, offline | `NFR-<AREA>` |
| [`release/`](release) | CI, APK install and upgrade, Play bundle | `REL-<AREA>` |
| [`known-issues.md`](known-issues.md) | Open defects and observations, with the cases that catch them | |

## Files by screen and function

| Area | File | IDs |
|---|---|---|
| App shell, tabs, error banners | [`ui/shell-navigation.md`](ui/shell-navigation.md) | `UI-NAV` |
| Sell screen | [`ui/sell.md`](ui/sell.md) | `UI-SELL` |
| Stock screen | [`ui/stock.md`](ui/stock.md) | `UI-STK` |
| Buy screen | [`ui/buy.md`](ui/buy.md) | `UI-BUY` |
| Accounts screen | [`ui/accounts.md`](ui/accounts.md) | `UI-ACC` |
| Selvam Fish Stall sample shop | [`ui/sample-shop.md`](ui/sample-shop.md) | `UI-DEMO` |
| Cloud copy card | [`ui/cloud-card.md`](ui/cloud-card.md) | `UI-CLD` |
| Sign-up and screen lock | [`ui/login-lock.md`](ui/login-lock.md) | `UI-LOCK` |
| Purchase and landed cost | [`functional/purchase-landed-cost.md`](functional/purchase-landed-cost.md) | `FN-BUY` |
| Sale, FIFO, pricing | [`functional/sale-fifo-pricing.md`](functional/sale-fifo-pricing.md) | `FN-SALE` |
| Stock, freshness, write-off | [`functional/stock-freshness-writeoff.md`](functional/stock-freshness-writeoff.md) | `FN-STK` |
| Day and week reports | [`functional/reports.md`](functional/reports.md) | `FN-RPT` |
| Expenses and money format | [`functional/expenses-money.md`](functional/expenses-money.md) | `FN-MONEY` |
| Language and fish names | [`functional/language.md`](functional/language.md) | `FN-I18N` |
| Phone storage and migration | [`data/storage.md`](data/storage.md) | `DATA-STO` |
| Backup and restore | [`data/backup-restore.md`](data/backup-restore.md) | `DATA-BKP` |
| Firebase cloud copy | [`sync/firebase.md`](sync/firebase.md) | `SYNC-FB` |
| End-to-end flows | [`e2e/shop-flows.md`](e2e/shop-flows.md) | `E2E-FLOW` |
| Performance and reliability | [`nonfunctional/performance-reliability.md`](nonfunctional/performance-reliability.md) | `NFR-PERF`, `NFR-REL`, `NFR-A11Y` |
| Build, install, Play | [`release/build-install.md`](release/build-install.md) | `REL-CI`, `REL-APK`, `REL-PLAY` |

## Case format

```markdown
### UI-SELL-001 · Short title

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R25-SELL | pilot |

**Preconditions:** State before step 1. Use a named data set (TD-1) where you can.

**Steps:**
1. One action per step.

**Expected:**
- What must be true. Exact text and figures where the app shows them.

**Notes:** Optional. Known issue, open question, or why the case exists.
```

- **ID:** `<PREFIX>-<AREA>-<NNN>`, three digits, unique, never reused. Retire a case by marking its title `[Retired]` and saying why in Notes; don't renumber.
- **Priority:** `P1` blocks a release (smoke set), `P2` important, `P3` edge or cosmetic.
- **Type:** Functional, Negative, Boundary, UI, Usability, Localisation, Regression, Data integrity, Performance, Reliability, Security, Compatibility.
- **Automation:** `Manual`, `Unit: <test file>` or `Manual + Unit: <test file>` when a Jest test covers the rule and the screen still needs a manual check.
- **Trace:** one or more keys from the table below, separated by commas.
- **Build:** `pilot` (`claude/pilot-ready-v1-1`), `demo` (`claude/demo-sample-data`), `firebase` (`claude/firebase-sync`). Once a branch is merged, change its cases to `pilot` (or the new main build name).

## Trace keys

Keys map to [`docs/ROADMAP.md`](../docs/ROADMAP.md) items and to the production readiness review (17 Dec 2026).

| Key | Requirement |
|---|---|
| `R1-BUY` | Record harbor trips: fish, kg, price, shelf life, shared trip costs give landed cost per kg |
| `R1-STOCK` | Cold-room stock by fish and batch, freshness badges, Sell first alert |
| `R1-SELL` | Sale takes oldest stock first (FIFO), live margin, price for target margin, undo |
| `R1-REPORT` | Week (Mon–Sun) sales, cost, wastage, net profit, margin per fish, stock movement |
| `R2-CI` | Lint, typecheck and tests run in CI and before builds |
| `R25-STORAGE` | Monthly files on the phone, safe writes, save-error banner, v1.0 data migrated |
| `R25-BACKUP` | Backup to a shared file, restore from file, 7-day backup reminder |
| `R25-SELL` | Sell opens first, weight chips, sell by amount, cleaning charge, Cash / UPI |
| `R25-COST` | Cost hidden by default (colour price check), Show cost toggle |
| `R25-NOCREDIT` | No credit: payment is Cash or UPI; old credit sales load as cash |
| `R25-ACCOUNTS` | Accounts Day / Week, shop expenses, money in by mode, cash in drawer |
| `R25-WRITEOFF` | Write-off any time with a reason |
| `R25-BUY` | Lot-total price, common fish chips with shelf-life defaults |
| `R25-TAMIL` | Tamil UI and Tamil fish names, big touch targets |
| `R26-BRAND` | Profitsh logo, launcher icons, app name |
| `R26-SPLASH` | Splash with the logo, then a welcome screen with a greeting in the owner's language |
| `R26-LOGIN` | Sign up once with the mobile number and an SMS code; every open unlocks with the phone's screen lock (branch `claude/login-lock`) |
| `R26-PLAY` | Upload-key signing, Play bundle workflow, targetSdk 36, removed permissions |
| `R3-DEMO` | Selvam Fish Stall sample shop, never saved (branch `claude/demo-sample-data`) |
| `R3-CLOUD` | One-way Firebase cloud copy (branch `claude/firebase-sync`) |
| `RV-F1` | Review F1: restore while saved books can't be read must save the restored books |
| `RV-F2` | Review F2: a damaged backup must be refused, not crash the app |
| `RV-F3` | Review F3: stock and report math must stay fast with months of history |
| `RV-F4` | Review F4: the sample shop must never be exported as a backup |
| `RV-F5` | Review F5: no undo for purchases, write-offs or past days' sales |
| `RV-F6` | Review F6: screens fit the phone's safe area (notch, gesture bar) |

## Test data sets

**TD-0 — empty shop.** Fresh install, or Accounts > Restore from a backup with no records.

**TD-1 — one harbor trip, today.** Buy tab, today, harbor "Kasimedu":
- Seer 10 kg at ₹800/kg, keeps 2 days
- Mackerel 20 kg at ₹180/kg, keeps 1 day
- Trip costs ₹900

Expected landed cost: Seer ₹862.07/kg, Mackerel ₹193.97/kg, total spend ₹12,500.
Stock value after saving: ₹12,500 (30.0 kg).

**TD-2 — TD-1 plus a trading day.**
- Sell Seer 1 kg at ₹1,200, cleaning ₹30, Cash
- Sell Mackerel 2 kg at ₹240, UPI
- Accounts > Day: expense Ice ₹200

Expected Accounts > Day (today): net profit ₹260, net margin 15.2%, fish sales ₹1,680,
cleaning charges ₹30, fish cost sold ₹1,250, wastage loss ₹0, shop expenses ₹200,
Cash ₹1,230, UPI ₹480, cash in drawer ₹1,030, "Sold 3 kg · bought 30 kg (₹12,500)".

**TD-3 — sample shop.** On `demo` builds: Accounts > Try a sample shop > Open Selvam Fish Stall (21 days of made-up trading).

**TD-BAD — damaged backup.** A file that parses but has a sale with no `allocations` (refused as damaged since the RV-F2 fix):

```json
{"app":"profitsh","version":2,"exportedAt":1,"state":{"batches":[{"id":"b1","variety":"Seer","qty":5,"costPerKg":800,"purchasedAt":1797000000000,"expiresAt":1797100000000}],"sales":[{"id":"s1","variety":"Seer","qty":1,"pricePerKg":900,"date":1797050000000}]}}
```

## Smoke set (run on every build handed to a shop)

All `P1` cases. `npm run testcases` lists the count by area in [`COVERAGE.md`](COVERAGE.md); in the
CSV, filter Priority = P1.

## Running a cycle in Excel

1. Run `npm run testcases` (or take `testcases.csv` from the branch).
2. Open `testcases.csv` in Excel. The last five columns (Result, Executed by, Date, App version, Defect) are blank for you to fill.
3. Save the cycle as a separate `.xlsx`; don't commit filled cycles over the CSV.

## Keeping this folder current

The rule is in [`AGENTS.md`](../AGENTS.md) under **Test cases**. In short: any change to a screen,
rule or file format updates the matching cases in the same commit, then `npm run testcases`.
`npm test` runs `__tests__/testcases.test.ts`, which fails if an ID is duplicated, a field is
missing or invalid, a trace key is unknown, or `testcases.csv` / `COVERAGE.md` are out of date.
