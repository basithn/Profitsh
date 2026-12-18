# Functional — Day and week reports

Source: `weekReport` / `periodReport`, `weekRange`, `dayRange` in `src/lib/logic.ts`.

### FN-RPT-001 · Net profit formula

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Unit: __tests__/pilot.test.ts | R1-REPORT, R25-ACCOUNTS | pilot |

**Preconditions:** TD-2.

**Steps:**
1. `periodReport(state, dayRange(now).start, dayRange(now).end)`.

**Expected:**
- revenue 1680, cleaningIncome 30, cogs 1250.01, grossProfit 429.99, wasteCost 0, expenses 200.
- netProfit = revenue + cleaning − cogs − waste − expenses = 259.99.
- marginPct = netProfit / (revenue + cleaning) = 15.2.

### FN-RPT-002 · Trip costs are not counted twice

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R1-REPORT, R1-BUY | pilot |

**Preconditions:** TD-2 (trip costs ₹900 inside landed cost).

**Steps:**
1. Run the day report.

**Expected:**
- tripCosts = 900 is reported as a memo only; netProfit stays 259.99 (trip costs reach profit only through the cost of fish sold or written off).

### FN-RPT-003 · Money in by mode and cash in drawer

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Unit: __tests__/pilot.test.ts | R25-ACCOUNTS | pilot |

**Preconditions:** TD-2.

**Steps:**
1. Run the day report.

**Expected:**
- cashSales 1230 (includes the ₹30 cleaning on the cash sale), upiSales 480.
- cashInHand = cashSales − all expenses = 1030.

### FN-RPT-004 · Stock movement per fish (opening, bought, sold, waste, closing)

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Unit: __tests__/logic.test.ts | R1-REPORT | pilot |

**Preconditions:** Week 1: buy Seer 10 kg, sell 6 kg, write off 1 kg. Week 2: buy 5 kg, sell 4 kg.

**Steps:**
1. Report week 2.

**Expected:**
- Seer: opening 3, purchased 5, sold 4, wasted 0, closing 4. opening + purchased − sold − wasted = closing.

### FN-RPT-005 · Week runs Monday 00:00 to next Monday 00:00

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Boundary | Unit: __tests__/logic.test.ts | R1-REPORT | pilot |

**Preconditions:** Sales on Sunday 23:59 and on the following Monday 00:00.

**Steps:**
1. `weekRange(now, 0)` for a Wednesday; `weekRange` with offset -1.
2. Report the week containing the Sunday.

**Expected:**
- Start is the Monday before at 00:00 local; end is 7 days later.
- Sunday 23:59 sale is in the week; Monday 00:00 sale is in the next week.
- On a Sunday, the current week is the one that started the Monday before (not tomorrow).

### FN-RPT-006 · Day range is local midnight to midnight

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Boundary | Manual | R25-ACCOUNTS | pilot |

**Preconditions:** Sales at 23:59 yesterday and 00:00 today.

**Steps:**
1. `dayRange(now, 0)` and `dayRange(now, -1)`.

**Expected:**
- Today's report has only the 00:00 sale; yesterday's only the 23:59 sale.
- On a daylight-saving change day the range is 23 or 25 hours and still ends at the next local midnight.

### FN-RPT-007 · Per-fish margin, averages and fish shown

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R1-REPORT | pilot |

**Preconditions:** TD-2; plus a fish bought and fully sold last week with no activity this week.

**Steps:**
1. Run today's report.

**Expected:**
- Seer avgPrice 1200, avgCost 862.07, profit 337.93, marginPct 28.16 (gross, before expenses).
- A fish with no opening, purchase, sale, waste or closing in the period is not listed.
- Profit per fish subtracts its wastage cost.

### FN-RPT-008 · Wastage counts in the period it was written off

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R1-REPORT, R25-WRITEOFF | pilot |

**Preconditions:** Buy Mackerel on Monday; write off 5 kg on Wednesday.

**Steps:**
1. Report Monday and Wednesday.

**Expected:**
- Wastage ₹(5 × landed cost) only on Wednesday; Monday shows none.

### FN-RPT-009 · Empty period

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Boundary | Manual | R1-REPORT | pilot |

**Preconditions:** TD-0.

**Steps:**
1. Run day and week reports.

**Expected:**
- All figures 0, marginPct 0 (no divide by zero), varieties empty.
