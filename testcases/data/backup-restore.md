# Data — Backup and restore

Source: `makeBackup`, `parseBackup`, `backupFileName`, `backupDue` in `src/lib/persist.ts`; `shareBackup`, `pickBackup` in `src/state/backup.ts`.
Screen flows are in `ui/accounts.md` (UI-ACC-013 to 018) and `ui/stock.md` (UI-STK-009, 010).

### DATA-BKP-001 · Backup file name and content

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual + Unit: __tests__/pilot.test.ts | R25-BACKUP | pilot |

**Preconditions:** TD-2. Back up now, save to Drive; open the file on a computer.

**Steps:**
1. Read the file name and JSON.

**Expected:**
- Name `Profitsh-backup-2026-12-18.json` (the phone's local date).
- JSON `{"app":"profitsh","version":2,"exportedAt":<ms>,"state":{…}}` with all trips, batches, sales, wastes, expenses and settings.
- Valid UTF-8; Tamil text (if any notes) readable.

### DATA-BKP-002 · Backup then restore on another phone gives identical books

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Data integrity | Manual | R25-BACKUP | pilot |

**Preconditions:** Phone A with 2+ weeks of books. Phone B with the app freshly installed.

**Steps:**
1. A: Back up now, send to WhatsApp.
2. B: download the file, Accounts > Restore from file, Replace.
3. Compare Stock, Accounts Day and Week for 3 dates on both phones.

**Expected:**
- Every figure matches, including settings (language, currency, target margin, show cost).

### DATA-BKP-003 · Parse accepts a v2 backup and a bare v1 state

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Unit: __tests__/pilot.test.ts | R25-BACKUP | pilot |

**Preconditions:** None.

**Steps:**
1. `parseBackup(makeBackup(state, t))`.
2. `parseBackup('{"batches":[],"sales":[]}')`.

**Expected:**
- 1: state equal to the original; summary {exportedAt t, sales, batches counts}.
- 2: accepted, exportedAt 0, counts 0.

### DATA-BKP-004 · Parse rejects junk

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Negative | Unit: __tests__/pilot.test.ts | R25-BACKUP | pilot |

**Preconditions:** None.

**Steps:**
1. `parseBackup` of: "not json", "null", "[]", '{"hello":1}', '{"app":"profitsh","state":{"sales":[]}}' (no batches).

**Expected:**
- Each: `{error: 'This file is not a Profitsh backup.'}`.

### DATA-BKP-005 · Parse rejects a structurally damaged backup

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Negative | Unit: __tests__/datasafety.test.ts | R25-BACKUP, RV-F2 | pilot |

**Preconditions:** TD-BAD; also variants with a batch missing `qty`, a sale with `allocations: "x"`, a sale with qty as a string.

**Steps:**
1. `parseBackup` of each, then `stockRows` and `weekReport` on any state it returns.

**Expected:**
- Each file is rejected as damaged (`parseBackup` returns `damaged: true`); sound backups still parse and `stockRows` and `weekReport` don't throw on them.
- Settings of the wrong type (language, currency, margin, shelf life) fall back to the defaults instead of being refused.

**Notes:** RV-F2 fixed on `claude/pilot-data-fixes`: `findProblem` in `src/lib/persist.ts` checks every record's fields and types. Before the fix TD-BAD was accepted and `stockRows` threw "sale.allocations is not iterable".

### DATA-BKP-006 · Backup reminder timing

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Boundary | Unit: __tests__/pilot.test.ts | R25-BACKUP | pilot |

**Preconditions:** None.

**Steps:**
1. `backupDue` for: empty shop, never backed up; shop with data never backed up; last backup 6 days 23 h ago; exactly 7 days ago; 7 days + 1 ms ago.

**Expected:**
- false; true; false; false; true.

### DATA-BKP-007 · Restore replaces, never merges

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Data integrity | Manual | R25-BACKUP | pilot |

**Preconditions:** Phone with TD-2. Backup file from a different shop with other fish.

**Steps:**
1. Restore the other shop's file, Replace.

**Expected:**
- Only the file's books remain; nothing from TD-2 is left (no mixed stock). Dialog warned "Everything now on this phone will be replaced."

### DATA-BKP-008 · Restore an old credit-era backup

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Regression | Manual | R25-BACKUP, R25-NOCREDIT | pilot |

**Preconditions:** Backup made on the v1.1 credit test build with credit sales.

**Steps:**
1. Restore it.

**Expected:**
- Accepted; credit sales appear as Cash; no credit screens or figures anywhere.

### DATA-BKP-009 · Sharing not available

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Negative | Manual | R25-BACKUP | pilot |

**Preconditions:** Device or emulator with no app that can receive files (or web build).

**Steps:**
1. Tap Back up now.

**Expected:**
- Alert "Sharing is not available on this phone."; Last backup unchanged.

### DATA-BKP-010 · Large backup

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Performance | Manual | R25-BACKUP, RV-F3 | pilot |

**Preconditions:** 12 months of busy books (generate with the sample-shop generator for 365 days, or a prepared file of about 5 MB).

**Steps:**
1. Restore it on a low-end phone (2–3 GB RAM). Then Back up now.

**Expected:**
- Restore completes without a crash or "app not responding"; backup file shares within a few seconds.
