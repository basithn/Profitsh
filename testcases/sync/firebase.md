# Sync — Firebase cloud copy

Source: branch `claude/firebase-sync`: `src/lib/cloud.ts` (paths, summaries, diff, batching), `src/state/cloud.ts` (auth, upload, retry), `database.rules.json`, `docs/FIREBASE-SETUP.md`.
One-way copy: phone → Firebase Realtime Database under `shops/{uid}/`. Nothing is read back into the app. The phone's files stay the source of truth.

### SYNC-FB-001 · Off unless all four config values are set

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Unit: __tests__/cloud.test.ts | R3-CLOUD | firebase |

**Preconditions:** None.

**Steps:**
1. `readCloudConfig` with all four `EXPO_PUBLIC_FIREBASE_*` values; with one missing; with one blank.

**Expected:**
- Config only when all four are present and non-blank; otherwise null (cloud copy off, no network calls).

### SYNC-FB-002 · First sync uploads the whole book

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R3-CLOUD | firebase |

**Preconditions:** Configured build, test Firebase project, TD-2 on the phone, empty database.

**Steps:**
1. Open the app with internet; wait for "Up to date".
2. Open the console at `shops/<Shop ID>/`.

**Expected:**
- Nodes: `meta`, `settings`, `stockNow`, `days/<today>`, `trips/<today>/<id>`, `batches/<today>/<id>` ×2, `sales/<today>/<id>` ×2, `expenses/<today>/<id>`.
- `days/<today>` matches Accounts > Day: sales 1710 (fish + cleaning), netProfit 259.99, cash and UPI split, cashInDrawer 1030.
- `stockNow` matches the Stock screen (Mackerel 18 kg, Seer 9 kg).

### SYNC-FB-003 · Each change sends only what changed

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Performance | Manual + Unit: __tests__/cloud.test.ts | R3-CLOUD | firebase |

**Preconditions:** Synced as SYNC-FB-002. Firebase console Usage tab, or the Realtime Database profiler.

**Steps:**
1. Record one sale.

**Expected:**
- One update writes the new `sales/<day>/<id>`, `days/<day>`, `stockNow` and `meta` paths only, not the whole book.

### SYNC-FB-004 · Undo and delete remove the record in the cloud

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Data integrity | Manual + Unit: __tests__/cloud.test.ts | R3-CLOUD | firebase |

**Preconditions:** Synced.

**Steps:**
1. Undo a sale. Remove an expense.

**Expected:**
- Their nodes disappear from the console; `days/<day>` totals update.

### SYNC-FB-005 · Only saved changes go up

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Data integrity | Manual | R3-CLOUD, R25-STORAGE | firebase |

**Preconditions:** Configured build. Phone storage full so saves fail (UI-NAV-004).

**Steps:**
1. Record a sale (red "Could not save" banner shows).

**Expected:**
- The sale does not appear in the cloud. It goes up only after a save succeeds.

### SYNC-FB-006 · Load error: nothing is sent

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Data integrity | Manual | R3-CLOUD, R25-STORAGE | firebase |

**Preconditions:** Configured build, synced. Then damage `core.json` (UI-NAV-005).

**Steps:**
1. Open the app with internet.

**Expected:**
- Cloud data stays as it was (no empty book uploaded over it, no deletes).

### SYNC-FB-007 · Restore sends the restored book and removes what's gone

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Data integrity | Manual | R3-CLOUD, R25-BACKUP | firebase |

**Preconditions:** Synced with TD-2; a backup of a different shop.

**Steps:**
1. Restore the other backup.

**Expected:**
- Cloud under the same Shop ID now matches the restored book; TD-2-only records are removed.

### SYNC-FB-008 · Offline work catches up; retry backs off

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Reliability | Manual | R3-CLOUD | firebase |

**Preconditions:** Configured build.

**Steps:**
1. Airplane mode; record 20 sales over an hour.
2. Internet back.
3. Separately: block writes with rules and watch retries in logcat.

**Expected:**
- All 20 sales arrive once each (no duplicates).
- On errors the app retries after about 1 minute, growing to at most 10 minutes; the shop's work is never blocked.

### SYNC-FB-009 · What was sent survives a restart

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Performance | Manual | R3-CLOUD | firebase |

**Preconditions:** Synced. `files/profitsh-data/cloud-sent.json` present.

**Steps:**
1. Restart the app with internet.

**Expected:**
- No full re-upload (only `meta` may change); status reaches "Up to date" quickly.
- Deleting `cloud-sent.json` and restarting sends everything again with no duplicates.

### SYNC-FB-010 · Large first upload is sent in batches

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Performance | Manual + Unit: __tests__/cloud.test.ts | R3-CLOUD, RV-F3 | firebase |

**Preconditions:** 6–12 months of books (restore a large backup), empty database.

**Steps:**
1. Turn on the cloud copy and watch the status and the UI.

**Expected:**
- Upload happens in batches of at most 300 paths / about 500 KB; the app stays usable while sending; ends "Up to date".

### SYNC-FB-011 · Security rules: each phone sees only its own shop

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Security | Manual | R3-CLOUD | firebase |

**Preconditions:** `database.rules.json` deployed. Two phones (two anonymous users). Firebase emulator or REST with each phone's ID token.

**Steps:**
1. As phone A, read and write `shops/<B's uid>/…`.
2. As anyone, read `shops/`.
3. Unauthenticated read of `shops/<A's uid>`.

**Expected:**
- All three are refused. Each phone can read and write only `shops/<own uid>/`.

### SYNC-FB-012 · Fish names with special characters

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Boundary | Manual + Unit: __tests__/cloud.test.ts | R3-CLOUD | firebase |

**Preconditions:** Buy fish named "Seer.big", "Prawn/tiger", "Crab #1", "நண்டு [L]".

**Steps:**
1. Let it sync.

**Expected:**
- No sync error. Names appear unchanged in values; settings shelf-life list is sent as a list, not as keys.

### SYNC-FB-013 · Reinstall gets a new Shop ID

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Functional | Manual | R3-CLOUD | firebase |

**Preconditions:** Synced; note the Shop ID.

**Steps:**
1. Uninstall, reinstall, restore the backup, let it sync.

**Expected:**
- A new Shop ID; the restored book is under it; the old Shop ID's data stays in Firebase (owner deletes it by hand if wanted, per setup doc).
