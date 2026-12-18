# UI — Stock screen

Source: `src/screens/Stock.tsx`. Rules behind it: `functional/stock-freshness-writeoff.md`.
Dates use the phone's date format (for example "18 Dec" or "Dec 18").

### UI-STK-001 · Empty cold room

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | UI | Manual | R1-STOCK | pilot |

**Preconditions:** TD-0.

**Steps:**
1. Open Stock.

**Expected:**
- Chips: In cold room 0.0 kg, Stock value (at cost) ₹0.
- Message "No stock yet. Record your harbor purchase in the Buy tab."
- No Sell first card, no backup reminder (no data yet).

### UI-STK-002 · Totals, fish cards and batch lines after a purchase

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R1-STOCK, R1-BUY | pilot |

**Preconditions:** TD-1 entered today (18 Dec in these examples).

**Steps:**
1. Open Stock.

**Expected:**
- In cold room 30.0 kg; Stock value (at cost) ₹12,500.
- Cards in order of nearest expiry: Mackerel 20 kg, then Seer 10 kg.
- Seer card: Avg cost / kg ₹862.07, Worth ₹8,621; batch line "10 kg of 10 · bought 18 Dec", "Cost ₹862.07/kg · use by 20 Dec", green pill "2 days left".
- Mackerel: Avg cost / kg ₹193.97, Worth ₹3,879; "use by 19 Dec"; amber pill "1 day left".

### UI-STK-003 · Freshness pills change day by day

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual + Unit: __tests__/logic.test.ts | R1-STOCK | pilot |

**Preconditions:** TD-1 entered today. Ability to move the phone date forward (Settings > System > Date & time, automatic off).

**Steps:**
1. Day 0: open Stock.
2. Move date +1 day, return to the app (wait up to one minute or switch tabs).
3. Move date +2 days. 4. Move date +3 days.

**Expected:**
- Day 0: Seer "2 days left" (green), Mackerel "1 day left" (amber).
- Day 1: Seer "1 day left" (amber), Mackerel "Sell today" (red).
- Day 2: Seer "Sell today", Mackerel "Expired 1d ago" (red).
- Day 3: Seer "Expired 1d ago", Mackerel "Expired 2d ago".
- Write off button is red (danger) for "Sell today" and expired lines, plain otherwise.

**Notes:** The screen re-reads the clock every minute (`useNow`), so a day change while the app is open shows within a minute.

### UI-STK-004 · Sell first card lists urgent batches

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R1-STOCK | pilot |

**Preconditions:** TD-1 entered today.

**Steps:**
1. Open Stock on day 0, then on day 1 (date moved +1).

**Expected:**
- Day 0: amber card "⚠ Sell first" with one line "Mackerel · 20 kg · 1 day left". Seer (2 days) not listed.
- Day 1: two lines, Seer "1 day left" and Mackerel "Sell today".
- When every batch has 2+ days left the card is not shown.

### UI-STK-005 · Write off part of a batch

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R25-WRITEOFF | pilot |

**Preconditions:** TD-1, day 0.

**Steps:**
1. On the Seer batch tap Write off.
2. Check the form, change Quantity (kg) to 1.5, tap reason "Given free".
3. Tap "Write off 1.5 kg".
4. Open Accounts > Day.

**Expected:**
- Form opens with Quantity = 10 (all that's left), reason "Spoiled" selected, button "Write off 10 kg"; the Write off button now reads Cancel.
- After confirming: form closes; Seer shows 8.5 kg; In cold room 28.5 kg.
- Accounts: Wastage loss ₹1,293 (1.5 × ₹862.07), red; Seer card "− Waste 1.5".

### UI-STK-006 · Write-off defaults to "Expired" for an expired batch

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R25-WRITEOFF | pilot |

**Preconditions:** TD-1, date moved +2 days (Mackerel expired).

**Steps:**
1. Tap Write off on the Mackerel batch.

**Expected:**
- Reason "Expired" is pre-selected. Quantity = 20.
- Reasons available: Spoiled, Expired, Unsold / thrown, Given free, Other.

### UI-STK-007 · Write-off quantity is capped at what is left

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Boundary | Manual + Unit: __tests__/logic.test.ts | R25-WRITEOFF | pilot |

**Preconditions:** TD-1.

**Steps:**
1. Write off on Seer; type Quantity 25.
2. Confirm.

**Expected:**
- Button reads "Write off 10 kg" while 25 is typed.
- Confirm writes off 10 kg only. Seer card disappears; wastage ₹8,621.

### UI-STK-008 · Write-off with zero or empty quantity is blocked

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Negative | Manual | R25-WRITEOFF | pilot |

**Preconditions:** TD-1.

**Steps:**
1. Write off on Seer, clear Quantity.
2. Type 0.
3. Tap Cancel.

**Expected:**
- Confirm button is disabled for empty and 0.
- Cancel closes the form with no change. Only one batch form is open at a time (opening another batch closes the first).

### UI-STK-009 · Weekly backup reminder and Back up now

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual + Unit: __tests__/pilot.test.ts | R25-BACKUP | pilot |

**Preconditions:** TD-1, never backed up (Accounts shows "Last backup: never").

**Steps:**
1. Open Stock.
2. Tap "Back up now" on the banner and share to WhatsApp "Message yourself" or Google Drive.
3. Return to Stock.

**Expected:**
- Amber banner "No backup in the last 7 days. If this phone is lost, the books are lost too." with action "Back up now".
- Share sheet opens with a file named "Profitsh-backup-YYYY-MM-DD.json" (today's date).
- After sharing the banner is gone; Accounts shows "Last backup: <today>".
- Move phone date forward 8 days: banner comes back.

### UI-STK-010 · Back up now when the share sheet is closed without sharing

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Negative | Manual | R25-BACKUP | pilot |

**Preconditions:** TD-1, never backed up.

**Steps:**
1. Tap "Back up now", then press Back to close the share sheet without choosing an app.
2. Look at the banner and at Accounts > Backup.

**Expected:**
- Banner stays and Last backup stays "never", because no file left the phone.

**Notes:** Likely fails today: Android resolves the share call when the sheet closes, so the app records a backup that never happened. Observation O-03.

### UI-STK-011 · Stock screen in Tamil

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Localisation | Manual | R25-TAMIL | pilot |

**Preconditions:** TD-1, language தமிழ்.

**Steps:**
1. Open Stock, open a write-off form.

**Expected:**
- Chips, pills ("…நாள்…"), batch lines, reasons and buttons in Tamil; fish names "வஞ்சிரம் · Seer", "அயிலை · Mackerel".
- Nothing is cut off.
