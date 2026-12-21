# Data — Phone storage and migration

Source: `toChunks`, `fromChunks`, `normalizeState`, `monthKey`, `isChunkName` in `src/lib/persist.ts`; `StoreProvider` in `src/state/store.tsx`.
Files live in the app's private folder `files/profitsh-data/`: `core.json` (settings, trips, batches) and one `log-YYYY-MM.json` per month (sales, wastes, expenses).
For on-phone checks use a debuggable build and `adb shell run-as com.profitsh.fishledger ls -l files/profitsh-data`.

### DATA-STO-001 · Books survive closing the app and restarting the phone

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Data integrity | Manual | R25-STORAGE | pilot |

**Preconditions:** TD-2.

**Steps:**
1. Swipe the app away. Open it.
2. Restart the phone. Open the app.

**Expected:**
- Accounts > Day matches TD-2 both times; settings (language, show cost, target margin) kept.

### DATA-STO-002 · Files are split by month

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual + Unit: __tests__/pilot.test.ts | R25-STORAGE | pilot |

**Preconditions:** Sales in November and December (move phone date back to record the November ones).

**Steps:**
1. List `files/profitsh-data/`.

**Expected:**
- `core.json`, `log-2026-11.json`, `log-2026-12.json`. No other files left behind (no `.tmp`).
- Each log holds only that month's sales, wastes and expenses; `core.json` has `"v":2`.

### DATA-STO-003 · A new sale rewrites only this month's log

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Performance | Manual | R25-STORAGE | pilot |

**Preconditions:** As DATA-STO-002. Note modified times.

**Steps:**
1. Record one sale today.
2. List the folder again.

**Expected:**
- Only `log-2026-12.json` has a new time. `core.json` and `log-2026-11.json` unchanged.
- Buying fish changes `core.json`.

### DATA-STO-004 · Round trip: split and join give back the same books

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Data integrity | Unit: __tests__/pilot.test.ts | R25-STORAGE | pilot |

**Preconditions:** State with records across 3 months, given out of date order.

**Steps:**
1. `fromChunks(toChunks(state))`.

**Expected:**
- Same trips, batches, settings; sales, wastes and expenses equal and sorted by date.
- Unknown file names in the input are ignored; no `core.json` gives null.

### DATA-STO-005 · Undo the only sale of a month removes that month's file

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Functional | Manual | R25-STORAGE | pilot |

**Preconditions:** A month with exactly one record (one sale), recorded today in a new month.

**Steps:**
1. Undo the sale.
2. List the folder.

**Expected:**
- That month's `log-YYYY-MM.json` is deleted (not left with old data).

### DATA-STO-006 · Writes don't interleave on fast taps

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Reliability | Manual | R25-STORAGE | pilot |

**Preconditions:** TD-1.

**Steps:**
1. Record 10 sales as fast as possible (1 kg chip + Save repeatedly), then immediately swipe the app away.
2. Reopen.

**Expected:**
- All 10 sales are there (or all that showed a "Saved" banner before the swipe); no load-error banner; files parse.

### DATA-STO-007 · A crash mid-write leaves the old file whole

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Reliability | Manual | R25-STORAGE | pilot |

**Preconditions:** TD-1, debuggable build.

**Steps:**
1. Record a sale and kill the process right after tapping Save (`adb shell am kill com.profitsh.fishledger` or force-stop) several times.
2. Reopen each time.

**Expected:**
- App always opens without the load-error banner; each file is either the old or the new version (write goes to `<name>.tmp` then is moved into place).

### DATA-STO-008 · v1.0 books (single AsyncStorage value) are brought over once

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Data integrity | Manual + Unit: __tests__/pilot.test.ts | R25-STORAGE | pilot |

**Preconditions:** Phone with the v1.0 APK (Fish Shop Ledger) and some purchases and sales.

**Steps:**
1. Install the current APK over it (same signing key; see REL-APK-002).
2. Open the app; check Stock and Accounts.
3. Restart the app.

**Expected:**
- All v1.0 purchases and sales are shown; old sales count as Cash.
- `profitsh-data/` now has `core.json` and log files.
- On restart books load from the files (the old `profitsh:v1` value is never written again).

### DATA-STO-009 · Missing fields from older versions are filled in

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Data integrity | Unit: __tests__/pilot.test.ts | R25-STORAGE | pilot |

**Preconditions:** Raw object with only `batches` and `sales`; and `null`.

**Steps:**
1. `normalizeState(raw)`; `normalizeState(null)`.

**Expected:**
- trips, wastes, expenses become empty lists; settings filled from defaults (₹, 25%, English, cost hidden, last backup 0) and any saved settings kept.
- `null` gives an empty shop.

### DATA-STO-010 · Old credit sales load as cash; credit data dropped

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Regression | Unit: __tests__/pilot.test.ts | R25-NOCREDIT | pilot |

**Preconditions:** Books from the v1.1 test build with credit: sales with `payment: 'credit'` and `customerId`, plus `customers` and `payments` lists.

**Steps:**
1. Load them (install over, or `normalizeState`).

**Expected:**
- Credit sales kept with payment 'cash' and no customerId; UPI sales stay UPI.
- `customers` and `payments` are gone. Stock and profit totals unchanged.

### DATA-STO-011 · Unreadable files block all writes

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Data integrity | Manual | R25-STORAGE | pilot |

**Preconditions:** Damage `core.json` as in UI-NAV-005. Copy the folder off the phone first.

**Steps:**
1. Open the app; buy, sell, change a setting.
2. Copy the folder off again and compare.

**Expected:**
- Files byte-for-byte the same as before. Load-error banner shown.

### DATA-STO-012 · A damaged month file is not silently skipped

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Data integrity | Manual | R25-STORAGE | pilot |

**Preconditions:** TD-2. Damage only `log-2026-12.json` (write `{bad`).

**Steps:**
1. Open the app.

**Expected:**
- Load-error banner; nothing is written over. The app does not open with December missing as if it never happened.

### DATA-STO-013 · Restored books are saved even after a load error

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Data integrity | Manual + Unit: __tests__/datasafety.test.ts | R25-STORAGE, R25-BACKUP, RV-F1 | pilot |

**Preconditions:** Load error showing (DATA-STO-011). A good backup.

**Steps:**
1. Restore from file, Replace.
2. List `profitsh-data/`; restart the app.

**Expected:**
- `profitsh-data/` now holds only the restored books; the unreadable files are in `profitsh-data-unreadable-<time>/`, unchanged.
- After restart no banner and the restored books show.

**Notes:** RV-F1 fixed on `claude/pilot-data-fixes` (see UI-ACC-018). Before the fix writes stayed blocked after the restore, so files were unchanged and the books were lost on restart. Passed on the emulator run 50770158337 (21 Dec 2026, Android 14 emulator, `Emulator.yml`).
