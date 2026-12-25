# UI — Selvam Fish Stall sample shop

Source: branch `claude/demo-sample-data` (`src/lib/demo.ts`, `src/state/store.tsx` startDemo / endDemo, `App.tsx` banner, `Accounts.tsx` card).
The shop name and figures are made up. Its books live in memory only and must never reach the owner's files, backups or the cloud copy.

### UI-DEMO-001 · Open the sample shop from Accounts

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual + Unit: __tests__/demo.test.ts | R3-DEMO | pilot |

**Preconditions:** TD-2 (owner's own books).

**Steps:**
1. Accounts, scroll to the "Try a sample shop" card; read the help text.
2. Tap "Open Selvam Fish Stall".

**Expected:**
- Card heading: "Try a sample shop" (Tamil: "சாம்பிள் கடையை பாருங்க"), so it doesn't read as the owner's shop name.
- Help: "Selvam Fish Stall is a sample shop with 3 weeks of buying and selling, to show how the app looks in use. Your own books stay as they are, and nothing you do there is saved."
- A blue strip under the header shows "Selvam Fish Stall" and a "Back to my books" button, on every tab.
- Sell, Stock and Accounts show the sample shop's fish (Seer, Trevally, Mackerel, Prawn, Sardine, …) with 21 days of history ending now.
- The card's button changes to "Back to my books".

### UI-DEMO-002 · Back to my books restores the owner's books exactly

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Data integrity | Manual | R3-DEMO | pilot |

**Preconditions:** TD-2, sample shop open.

**Steps:**
1. In the sample shop, record a sale and an expense.
2. Tap "Back to my books" in the strip.

**Expected:**
- Strip disappears; Accounts > Day matches TD-2 exactly (net profit ₹260).
- The sale and expense made in the sample shop are nowhere in the owner's books.

### UI-DEMO-003 · Nothing done in the sample shop is saved

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Data integrity | Manual | R3-DEMO | pilot |

**Preconditions:** TD-2, debuggable build. Note the size and time of files in `files/profitsh-data/` (`adb shell run-as com.profitsh.fishledger ls -l files/profitsh-data`).

**Steps:**
1. Open the sample shop; buy, sell, write off, add an expense, change language.
2. Force-stop the app (`adb shell am force-stop com.profitsh.fishledger`) without tapping Back to my books.
3. Open the app.

**Expected:**
- Files in `profitsh-data` unchanged (same sizes and times).
- App opens on the owner's books (TD-2), no strip.

### UI-DEMO-004 · Backup and restore are hidden in the sample shop

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Security | Manual | R3-DEMO, RV-F4 | pilot |

**Preconditions:** Sample shop open.

**Steps:**
1. Accounts: scroll through.

**Expected:**
- No Backup card (no Back up now, no Restore from file).

### UI-DEMO-005 · Stock backup reminder never exports the sample shop

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Security | Manual + Unit: __tests__/datasafety.test.ts | R3-DEMO, RV-F4 | pilot |

**Preconditions:** Sample shop open (its last backup is set to 2 days ago).

**Steps:**
1. Keep the app open and move the phone date forward 6 days.
2. Open Stock and wait up to one minute.

**Expected:**
- No "Back up now" banner in the sample shop; nothing offers to share the sample books as a backup.

**Notes:** RV-F4 fixed on `claude/pilot-data-fixes`: the Stock reminder is hidden in the sample shop and Back up now does nothing there (rule `backupReminder` covered by `__tests__/datasafety.test.ts`). Before the fix the Stock banner was not hidden, so "Back up now" shared Selvam Fish Stall's books as a normal backup file, and restoring that file would replace real books. Passed on the emulator run 50770158337 (21 Dec 2026, Android 14 emulator, `Emulator.yml`).

### UI-DEMO-006 · Sample shop uses the owner's language and target margin 20%

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual + Unit: __tests__/demo.test.ts | R3-DEMO | pilot |

**Preconditions:** Owner's books in தமிழ், target margin 25%.

**Steps:**
1. Open the sample shop; look at the strip and Accounts > Settings.

**Expected:**
- Strip reads "செல்வம் மீன் கடை", button "என் கணக்குக்கு போ".
- Target margin in the sample shop shows 20. After Back to my books it is 25 again.

### UI-DEMO-007 · Sample shop never reaches the cloud copy

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Security | Manual | R3-DEMO, R3-CLOUD | pilot |

**Preconditions:** A build with both `claude/demo-sample-data` and `claude/firebase-sync` merged and Firebase configured. Owner's books synced.

**Steps:**
1. Open the sample shop and record a sale.
2. Check the Firebase console under `shops/<Shop ID>/`.

**Expected:**
- No sample shop records appear; last sync time does not change.

**Notes:** Holds by design (save is blocked in the sample shop and the cloud copy only follows saves). Run once the two branches are merged.

### UI-DEMO-008 · Web preview opens the sample shop with ?demo=1

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Functional | Manual | R3-DEMO | pilot |

**Preconditions:** Web build served locally (`npx expo export --platform web`).

**Steps:**
1. Open the web build with `?demo=1` in the address.
2. Open it without the parameter.

**Expected:**
- With `?demo=1` the sample shop opens straight away; without it the empty books show.
- On a phone the parameter has no meaning (Android only opens own books at start).
