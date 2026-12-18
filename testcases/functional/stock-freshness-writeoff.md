# Functional — Stock, freshness and write-off

Source: `remaining`, `stockRows`, `daysLeft`, `freshness`, `addWaste` in `src/lib/logic.ts`.

### FN-STK-001 · Remaining = bought − sold − written off, never below 0

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Unit: __tests__/logic.test.ts | R1-STOCK | pilot |

**Preconditions:** Seer batch 10 kg; sales allocating 3 kg and 1.5 kg from it; a write-off of 2 kg.

**Steps:**
1. `remaining(batch, state)`.
2. Add a bad record allocating 10 kg more (as a restored file could) and call again.

**Expected:**
- 3.5 kg. With the bad record: 0, not negative.

### FN-STK-002 · Stock rows group batches by fish and sort by nearest expiry

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual + Unit: __tests__/logic.test.ts | R1-STOCK | pilot |

**Preconditions:** TD-2 plus a second Seer batch 5 kg at ₹900 bought today keeping 3 days.

**Steps:**
1. `stockRows(state)`.

**Expected:**
- Mackerel row first (expires tomorrow): 18 kg, value ₹3,491.46, avg ₹193.97.
- Seer row: 14 kg, value 9 × 862.07 + 5 × 900 = ₹12,258.63, avg ₹875.62; batches sorted by expiry (₹862.07 batch first).
- Batches with 0 kg left are left out; a fish with nothing left has no row.

### FN-STK-003 · Days left and freshness bands

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Unit: __tests__/logic.test.ts | R1-STOCK | pilot |

**Preconditions:** Batch expiring at 20 Dec 00:00.

**Steps:**
1. `daysLeft` / `freshness` at 17 Dec 23:59, 18 Dec 10:00, 19 Dec 00:01, 20 Dec 18:00, 21 Dec 08:00.

**Expected:**
- 3 'ok'; 2 'ok'; 1 'soon'; 0 'today'; -1 'expired'.
- Only calendar days count, not hours.

### FN-STK-004 · Freshness across a clock change

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Boundary | Manual | R1-STOCK | pilot |

**Preconditions:** Phone time zone set to one with daylight saving (for example Europe/London); batch bought the day before the clock change, keeps 2 days.

**Steps:**
1. Check days left on each day across the change.

**Expected:**
- Counts down 2, 1, 0 with no skipped or repeated day.

**Notes:** India has no daylight saving; this protects shops abroad and phones set to another zone.

### FN-STK-005 · Write-off is capped at remaining and keeps the batch cost

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Unit: __tests__/logic.test.ts | R25-WRITEOFF | pilot |

**Preconditions:** TD-2 (Seer batch 9 kg left at ₹862.07).

**Steps:**
1. `addWaste` 12 kg, reason 'spoiled'.

**Expected:**
- One waste record: qty 9, costPerKg 862.07, variety Seer, reason 'spoiled'. Remaining 0.

### FN-STK-006 · Write-off refused for 0 kg, unknown batch or empty batch

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Negative | Manual | R25-WRITEOFF | pilot |

**Preconditions:** TD-1, plus a batch already at 0 kg.

**Steps:**
1. `addWaste` qty 0; qty -1; batchId 'nope'; the empty batch with qty 1.

**Expected:**
- Each returns the same state object (no change, no record).

### FN-STK-007 · Write-off reasons stored as keys

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Functional | Manual | R25-WRITEOFF | pilot |

**Preconditions:** Stock screen.

**Steps:**
1. Write off with each reason.

**Expected:**
- Stored reason is one of 'spoiled', 'expired', 'unsold', 'free', 'other' (language-independent), so reports and the cloud copy read the same in English and Tamil.
