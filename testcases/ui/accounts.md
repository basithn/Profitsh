# UI — Accounts screen

Source: `src/screens/Accounts.tsx`. Rules behind it: `functional/reports.md`, `functional/expenses-money.md`, `data/backup-restore.md`.

### UI-ACC-001 · Day view of TD-2

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual + Unit: __tests__/pilot.test.ts | R25-ACCOUNTS, R1-REPORT | pilot |

**Preconditions:** TD-2 entered today.

**Steps:**
1. Open Accounts (Day is selected).

**Expected:**
- Date line shows today's date with subtitle "Today"; next arrow disabled.
- Net profit ₹260 in green.
- Chips: Net margin 15.2%, Fish sales ₹1,680, Cleaning charges ₹30, Fish cost sold ₹1,250, Wastage loss ₹0, Shop expenses ₹200.
- "Sold 3 kg · bought 30 kg (₹12,500)".
- Money in: Cash ₹1,230, UPI ₹480; "Cash in drawer (from this day)" ₹1,030 with help "Cash sales − expenses. Add your opening cash to compare with the drawer."

### UI-ACC-002 · Per-fish cards and stock movement

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R1-REPORT | pilot |

**Preconditions:** TD-2.

**Steps:**
1. Scroll to the fish cards on Accounts > Day.

**Expected:**
- Mackerel: pill "Margin 19.18%"; "Avg cost ₹193.97 → avg price ₹240 per kg · profit ₹92"; Opening 0, + Bought 20, − Sold 2, − Waste 0, = Left 18.
- Seer: "Margin 28.16%"; "Avg cost ₹862.07 → avg price ₹1200 per kg · profit ₹338"; 0 / 10 / 1 / 0 / 9.
- Cards in alphabetical order.

### UI-ACC-003 · Fish with stock but no sales in the period

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | UI | Manual | R1-REPORT | pilot |

**Preconditions:** TD-1 only (no sales).

**Steps:**
1. Open Accounts > Day.

**Expected:**
- Each fish card shows the pill "No sales".
- Desired: the "Avg cost ₹0 → avg price ₹0" line is replaced by something meaningful or hidden.

**Notes:** Today it prints ₹0 for both. Observation O-06 (seen during pitch screenshots).

### UI-ACC-004 · Move between days

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R25-ACCOUNTS | pilot |

**Preconditions:** TD-2 today, one sale yesterday.

**Steps:**
1. Tap the previous arrow once, then again, then next twice.

**Expected:**
- One back: yesterday's date, subtitle "Yesterday", only yesterday's figures.
- Two back: no subtitle; "No activity in this period." if nothing happened.
- Next arrow disabled again on today.

### UI-ACC-005 · Week view and week navigation

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual + Unit: __tests__/logic.test.ts | R1-REPORT | pilot |

**Preconditions:** TD-2 plus sales on two other days this week (Monday to today).

**Steps:**
1. Tap Week.
2. Tap previous twice.
3. Tap Day, then Week again.

**Expected:**
- Week label "<Monday> – <Sunday>" with subtitle "This week"; totals add up all days Monday 00:00 to Sunday 23:59.
- Previous: "Last week", then "2 weeks ago".
- Switching between Day and Week always resets to the current period.
- "Cash in drawer (from this week)".

### UI-ACC-006 · Add an expense for today

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual + Unit: __tests__/pilot.test.ts | R25-ACCOUNTS | pilot |

**Preconditions:** TD-1.

**Steps:**
1. Accounts > Day > Shop expenses: tap Wages, Amount 700, Note "  Ravi  ".
2. Tap Add expense.

**Expected:**
- Categories: Ice, Covers, Wages, Rent, Power, Other.
- Row "Wages · Ravi" ₹700 appears; fields clear; category stays Wages.
- Shop expenses ₹700; net profit and cash in drawer drop by ₹700.

### UI-ACC-007 · Expense needs an amount

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Negative | Manual + Unit: __tests__/pilot.test.ts | R25-ACCOUNTS | pilot |

**Preconditions:** Accounts > Day.

**Steps:**
1. Leave Amount empty; type 0; type -50.

**Expected:**
- Add expense disabled for empty, 0 and negative amounts.

### UI-ACC-008 · Expense entered on a past day is dated to that day

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R25-ACCOUNTS | pilot |

**Preconditions:** TD-1.

**Steps:**
1. Accounts > Day, go back to yesterday.
2. Add Rent ₹500.
3. Go to today.

**Expected:**
- Rent ₹500 shows under yesterday and counts in yesterday's net profit.
- Today shows no Rent row.

### UI-ACC-009 · Remove an expense

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R25-ACCOUNTS | pilot |

**Preconditions:** TD-2 (Ice ₹200).

**Steps:**
1. Tap ✕ on the Ice row; Cancel.
2. Tap ✕ again; Remove.

**Expected:**
- Cancel keeps it. Remove deletes it; Shop expenses ₹0; net profit ₹460; cash in drawer ₹1,230.

### UI-ACC-010 · Week view lists expenses with dates and has no entry form

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | UI | Manual | R25-ACCOUNTS | pilot |

**Preconditions:** Expenses on two days this week.

**Steps:**
1. Accounts > Week.

**Expected:**
- Expense rows start with their date ("18 Dec · Ice"), newest first.
- No category chips, Amount field or Add expense button in Week view.

### UI-ACC-011 · Net loss shows in red

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R1-REPORT | pilot |

**Preconditions:** TD-1. Write off all Mackerel (20 kg, ₹3,879).

**Steps:**
1. Open Accounts > Day.

**Expected:**
- Net profit -₹3,879 in red; Net margin 0%; Wastage loss ₹3,879 in red.

### UI-ACC-012 · Share summary text

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R25-ACCOUNTS | pilot |

**Preconditions:** TD-2.

**Steps:**
1. Tap "💬 Share summary" and share to WhatsApp (message yourself).

**Expected:**
- Message lines: date; Fish sales ₹1,680; Cleaning charges ₹30; Fish cost sold ₹1,250; Wastage loss ₹0; Shop expenses ₹200; Net profit ₹260 (15.2%); "Cash ₹1,230 · UPI ₹480"; then one line per fish sold: "Mackerel: 2 kg, 19.18%, ₹92" and "Seer: 1 kg, 28.16%, ₹338".
- In Tamil mode the labels are Tamil.

### UI-ACC-013 · Backup card

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R25-BACKUP | pilot |

**Preconditions:** TD-2, never backed up.

**Steps:**
1. Scroll to Backup. 2. Tap Back up now and save to Google Drive.

**Expected:**
- Help text "Saves all your books to one file. Send it to yourself on WhatsApp or save it to Google Drive."
- "Last backup: never" changes to today's date after sharing.

### UI-ACC-014 · Restore from a good backup

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R25-BACKUP | pilot |

**Preconditions:** A backup made from TD-2. Then on the phone: record one extra sale (so the phone differs from the file).

**Steps:**
1. Accounts > Restore from file; pick the backup.
2. Read the dialog; tap Replace.
3. Close and reopen the app.

**Expected:**
- Dialog "Replace all data on this phone?" / "The file has 2 sales and 2 stock batches. Everything now on this phone will be replaced." with Cancel and Replace.
- After Replace: "Restored."; the extra sale is gone; Accounts matches TD-2.
- After reopening, the restored books are still there.

### UI-ACC-015 · Restore cancelled at picker or dialog changes nothing

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Negative | Manual | R25-BACKUP | pilot |

**Preconditions:** TD-2.

**Steps:**
1. Restore from file, press Back in the file picker.
2. Restore from file, pick a backup, tap Cancel in the dialog.

**Expected:**
- No dialog after step 1. Books unchanged after both.

### UI-ACC-016 · Restore a file that is not a backup

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Negative | Manual + Unit: __tests__/pilot.test.ts | R25-BACKUP | pilot |

**Preconditions:** TD-2. A photo, a PDF and a JSON file `{"hello":1}` on the phone.

**Steps:**
1. Restore from file and pick each file in turn.

**Expected:**
- Each time: alert "This file is not a Profitsh backup." Books unchanged.

### UI-ACC-017 · Restore a damaged backup (TD-BAD)

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Reliability | Manual | R25-BACKUP, RV-F2 | pilot |

**Preconditions:** TD-2 saved. TD-BAD file on the phone.

**Steps:**
1. Restore from file, pick TD-BAD.
2. If a Replace dialog appears, tap Replace.
3. Reopen the app.

**Expected:**
- The file is refused with "This file is not a Profitsh backup." (or a clear "damaged" message) and the books stay as TD-2.
- The app never crashes.

**Notes:** RV-F2 fixed on `claude/pilot-data-fixes`: the file is refused with "This backup file is damaged, so it was not used. Your books are unchanged." and no Replace dialog appears. Before the fix the dialog offered "1 sales and 1 stock batches", Replace saved it, and the app crashed on every launch after that. Rule covered by `__tests__/datasafety.test.ts`. Passed on the emulator run 50770158337 (21 Dec 2026, Android 14 emulator, `Emulator.yml`).

### UI-ACC-018 · Restore while saved books can't be read

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Reliability | Manual | R25-BACKUP, R25-STORAGE, RV-F1 | pilot |

**Preconditions:** A good backup of TD-2. Saved books damaged as in UI-NAV-005 (load-error banner showing).

**Steps:**
1. Accounts > Restore from file, pick the good backup, Replace.
2. Check the screens.
3. Close and reopen the app.

**Expected:**
- After Replace the books show TD-2 and the load-error banner goes away.
- After reopening, TD-2 is still there and no error banner shows.

**Notes:** RV-F1 fixed on `claude/pilot-data-fixes`: Replace moves the unreadable files into `profitsh-data-unreadable-<time>/` (kept, not deleted) and saves the restored books, so they survive a restart. Before the fix step 3 brought back the error banner and empty books. Storage rule covered by `__tests__/datasafety.test.ts`. Passed on the emulator run 50770158337 (21 Dec 2026, Android 14 emulator, `Emulator.yml`).

### UI-ACC-019 · Language switch

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Localisation | Manual | R25-TAMIL | pilot |

**Preconditions:** TD-2, English.

**Steps:**
1. Settings > Language: tap தமிழ்.
2. Visit all four tabs.
3. Restart the app. 4. Switch back to English.

**Expected:**
- All screens switch at once; tab labels become Tamil (Sell = விற்பனை); header subtitle "மீன் கடை கணக்கு".
- Choice survives restart. English restores all labels.
- Figures and fish data unchanged.

### UI-ACC-020 · Currency symbol

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Boundary | Manual | R25-ACCOUNTS | pilot |

**Preconditions:** TD-2.

**Steps:**
1. Change Currency symbol to "Rs".
2. Try typing 5 characters.
3. Clear the field.

**Expected:**
- All amounts show "Rs" (for example Rs1,680) on every screen.
- Field accepts at most 4 characters.
- Empty: amounts show with no symbol. Desired: the app refuses an empty symbol or falls back to ₹ (observation O-07).

### UI-ACC-021 · Target margin setting

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Boundary | Manual | R25-COST | pilot |

**Preconditions:** Any data.

**Steps:**
1. Type 30. 2. Type 95. 3. Clear the field. 4. Type "abc" (if the keyboard allows).

**Expected:**
- 30 saved; Sell shows "Price for 30%".
- 95 becomes 90 (cap).
- Empty becomes 0. Non-numbers become 0.
- Value survives restart.
