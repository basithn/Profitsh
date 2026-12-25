# End-to-end — Shop flows

Whole flows across screens, the way an owner uses the app. Run on a real phone.

### E2E-FLOW-001 · First day: install to day close

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R1-BUY, R1-SELL, R1-STOCK, R25-ACCOUNTS | pilot |

**Preconditions:** Fresh install, English.

**Steps:**
1. Open the app (Sell shows "Nothing in stock to sell.").
2. Buy: enter TD-1, save (lands on Stock).
3. Sell: Seer 1 kg ₹1,200 + ₹30 cleaning Cash; Mackerel 2 kg ₹240 UPI.
4. Accounts > Day: add Ice ₹200.
5. Share summary to yourself.

**Expected:**
- Every screen agrees with TD-2: Stock Seer 9 kg and Mackerel 18 kg; Accounts net profit ₹260, cash in drawer ₹1,030; shared text matches.

### E2E-FLOW-002 · Next morning: sell first, write off, buy again

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R1-STOCK, R25-WRITEOFF, R1-SELL | pilot |

**Preconditions:** E2E-FLOW-001 done; phone date +1 day.

**Steps:**
1. Stock: Sell first lists Mackerel "Sell today" and Seer "1 day left".
2. Sell all 18 kg Mackerel at ₹240 Cash.
3. Next day (+1): write off remaining Seer as Expired.
4. Buy Seer 8 kg ₹820, trip costs ₹400, save. Sell 2 kg.

**Expected:**
- New Seer sale costs ₹870/kg (landed), not the written-off batch.
- Accounts > Week shows both days; wastage on day 3 only; per-fish movement adds up.

### E2E-FLOW-003 · A full week close

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R1-REPORT, R25-ACCOUNTS | pilot |

**Preconditions:** Seven days of buying and selling Monday to Sunday (use the phone date), with daily expenses.

**Steps:**
1. On Sunday evening open Accounts > Week (This week).
2. Add up the seven Day views by hand.
3. On Monday, open Week: it shows the new week; previous arrow shows "Last week".

**Expected:**
- Week totals equal the sum of the seven days for sales, cost, wastage, expenses, net profit, cash and UPI.
- Opening stock of the week = closing of the week before.

### E2E-FLOW-004 · Lost phone: back up, restore on a new phone, keep selling

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Data integrity | Manual | R25-BACKUP | pilot |

**Preconditions:** Phone A with a week of books.

**Steps:**
1. A: Back up now to Google Drive.
2. Phone B: install, Restore from file, Replace.
3. B: record a sale of a fish in stock.

**Expected:**
- B matches A. The new sale takes the oldest stock (FIFO continues from restored batches).

### E2E-FLOW-005 · Tamil-speaking owner runs a day

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Usability | Manual | R25-TAMIL | pilot |

**Preconditions:** Fresh install; a pilot shop owner (or native speaker) with no help.

**Steps:**
1. Switch to தமிழ் in Accounts > Settings.
2. Owner records a harbor purchase, three sales (one by amount, one with cleaning, one UPI), one write-off and one expense.

**Expected:**
- Owner completes each task without asking what a word means; note any word they stumble on.
- Figures match what the owner expects at day close.

### E2E-FLOW-006 · Busy counter speed

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Usability | Manual | R25-SELL | pilot |

**Preconditions:** TD-1 with last prices set (one earlier sale per fish).

**Steps:**
1. Time recording 10 sales in a row: tap fish, tap weight chip, (Cash default) Save.

**Expected:**
- Each sale takes 3 taps and under about 5 seconds; no keyboard needed when the last price is right.

### E2E-FLOW-007 · Upgrade keeps the books

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Data integrity | Manual | R25-STORAGE | pilot |

**Preconditions:** Phone with the previous pilot APK (v1.1.1) and a week of books.

**Steps:**
1. Install the new APK over it (do not uninstall).
2. Open the app.

**Expected:**
- All books, settings and language kept; app name and icon now Profitsh.

### E2E-FLOW-008 · Sample shop tour and back (demo build)

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Data integrity | Manual | R3-DEMO | pilot |

**Preconditions:** TD-2 on a demo build.

**Steps:**
1. Open Selvam Fish Stall; visit all tabs; record a sale.
2. Back to my books.
3. Back up now; restore that file on another phone.

**Expected:**
- Owner's books unchanged at every step; the backup holds TD-2, never the sample shop.
