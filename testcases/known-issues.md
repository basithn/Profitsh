# Known issues and observations

Cases that are expected to fail on the current build, and things noticed while writing the cases.
When a fix lands, re-run the listed cases, move the row to **Fixed** with the commit, and update the case's Notes.

## Defects (from the production readiness review, 17 Dec 2026)

| ID | Problem | Cases that catch it | Branch | Status |
|---|---|---|---|---|
| RV-F1 | Restoring a backup while saved books can't be read shows the books but never saves them; they are gone after a restart | UI-ACC-018, DATA-STO-013, UI-NAV-005 | pilot | Fixed on `claude/pilot-data-fixes` |
| RV-F2 | A backup that parses but has broken records (TD-BAD) is accepted; the app then crashes on every launch, with no error screen | UI-ACC-017, DATA-BKP-005, NFR-REL-001, NFR-REL-002 | pilot | Fixed on `claude/pilot-data-fixes` |
| RV-F3 | Stock math reruns over all history; screens slow down after about 6 months of busy books | NFR-PERF-002, DATA-BKP-010, SYNC-FB-010 | pilot | Open |
| RV-F4 | In the sample shop, the Stock tab's "Back up now" banner exports Selvam Fish Stall as a normal backup | UI-DEMO-005 | demo | Fixed on `claude/pilot-data-fixes` |
| RV-F5 | No undo for a purchase, a write-off or a sale from an earlier day | (gap, no case yet: add when undo is designed) | pilot | Open |
| RV-F6 | Tab bar is drawn behind the system navigation bar: on an Android 14 emulator with 3-button navigation the tab labels are under the system buttons, and tapping Accounts opens Recents | UI-NAV-007 | pilot | Fixed on `claude/pilot-data-fixes` for 3-button navigation (emulator); gesture, notch and keyboard need a real phone |

## Observations (not confirmed defects; need a product decision)

| ID | What happens | Case | Suggestion |
|---|---|---|---|
| O-01 | The load-error banner is fixed English text, also in Tamil mode | UI-NAV-006 | Move the text into the dictionary |
| O-02 | Expired fish still shows on Sell and is sold first, with no warning | UI-SELL-018 | Decide: warn on Sell, or keep (owner may sell at a discount) |
| O-03 | "Back up now" records a backup even if the share sheet was closed without sharing | UI-STK-010 | Ask the owner to confirm, or only count it when a target app was chosen |
| O-04 | "SEER" and "Seer" become two fish | UI-BUY-006, FN-BUY-006 | Match existing names case-insensitively |
| O-05 | A Buy line with a name but no price is silently left out when saving | UI-BUY-007 | Show which lines will be skipped, or block Save |
| O-06 | A fish with no sales in the period shows "Avg cost ₹0 → avg price ₹0" | UI-ACC-003 | Hide the line or show stock cost |
| O-07 | Currency symbol can be emptied; amounts then show with no symbol | UI-ACC-020 | Fall back to ₹ when empty |
| O-08 | Dates follow the phone's language, not the app's | FN-I18N-005 | Format dates from the app language |

## Fixed

| ID | Fixed in | Re-tested cases |
|---|---|---|
| RV-F1 | `claude/pilot-data-fixes`: restore moves the unreadable files aside and saves the restored books | UI-ACC-018, DATA-STO-013 (unit: `__tests__/datasafety.test.ts`); passed on the emulator run 50770158337 (21 Dec 2026, Android 14 emulator, `Emulator.yml`); real phone still to do |
| RV-F2 | `claude/pilot-data-fixes`: backups and saved books with broken records are refused; each tab has an error screen | UI-ACC-017, DATA-BKP-005, NFR-REL-002 damaged-books part (unit: `__tests__/datasafety.test.ts`); passed on the emulator run 50770158337 (21 Dec 2026, Android 14 emulator, `Emulator.yml`); real phone still to do |
| RV-F6 | `claude/pilot-data-fixes`: header and tab bar keep clear of the status and navigation bars | UI-NAV-007 passed on the emulator run 50795395416 (21 Dec 2026) (3-button navigation); real phone still to do |
| RV-F4 | `claude/pilot-data-fixes`: Stock backup reminder hidden in the sample shop | UI-DEMO-005, UI-DEMO-004 (unit: `__tests__/datasafety.test.ts`); passed on the emulator run 50770158337 (21 Dec 2026, Android 14 emulator, `Emulator.yml`); real phone still to do |
