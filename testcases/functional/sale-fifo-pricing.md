# Functional — Sale, FIFO and pricing

Source: `addSale`, `allocateFifo`, `allocCost`, `remaining`, `deleteSale`, `marginPct`, `priceForMargin`, `kgForAmount`, `saleTotal`, `payModeOf`, `lastSellingPrice` in `src/lib/logic.ts`.

### FN-SALE-001 · Oldest expiry is sold first, across batches

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Unit: __tests__/logic.test.ts | R1-SELL | pilot |

**Preconditions:** Mackerel batch A 5 kg at ₹180 expiring tomorrow; batch B 10 kg at ₹200 expiring in 2 days.

**Steps:**
1. `addSale` Mackerel 7 kg at ₹250.

**Expected:**
- Allocations: A 5 kg @ ₹180, B 2 kg @ ₹200. Cost of sale ₹1,300.
- Remaining A 0 kg, B 8 kg.

### FN-SALE-002 · Same expiry: earlier purchase first

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R1-SELL | pilot |

**Preconditions:** Two Seer batches with the same expiresAt, bought at 06:00 (₹800) and 09:00 (₹850).

**Steps:**
1. Sell 1 kg.

**Expected:**
- Allocation from the 06:00 batch (₹800).

### FN-SALE-003 · Not enough stock is refused with a message

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Negative | Unit: __tests__/logic.test.ts | R1-SELL | pilot |

**Preconditions:** TD-2 (Seer 9 kg left).

**Steps:**
1. `addSale` Seer 20 kg at ₹1,000.

**Expected:**
- Error "Only 9 kg of Seer in stock"; state returned unchanged; no sale added.

### FN-SALE-004 · Weight and price must be above zero

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Negative | Unit: __tests__/pilot.test.ts | R1-SELL | pilot |

**Preconditions:** TD-1.

**Steps:**
1. `addSale` with qty 0; qty -1; qty NaN; then price 0.

**Expected:**
- "Enter the weight sold" for the qty cases; "Enter the price" for price 0. No sale added.

### FN-SALE-005 · Only Cash or UPI is stored; anything else becomes Cash

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Unit: __tests__/pilot.test.ts | R25-NOCREDIT | pilot |

**Preconditions:** TD-1.

**Steps:**
1. `addSale` with payment 'upi', with no payment, and with payment 'credit' (forced through the type).

**Expected:**
- 'upi' stays UPI; missing and 'credit' are stored as 'cash'.
- `payModeOf` returns 'cash' for an old sale with no payment field.

### FN-SALE-006 · Cleaning charge is stored only when above zero

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Unit: __tests__/pilot.test.ts | R25-SELL | pilot |

**Preconditions:** TD-1.

**Steps:**
1. Sell with cleaning 30.456; with cleaning 0; with cleaning -10.

**Expected:**
- 30.456 stored as 30.46; 0 and -10 leave no cleaning field.
- `saleTotal` = qty × price + cleaning (Seer 1 kg × ₹1,200 + ₹30 = ₹1,230).

### FN-SALE-007 · Kg for an amount

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Boundary | Unit: __tests__/pilot.test.ts | R25-SELL | pilot |

**Preconditions:** None.

**Steps:**
1. `kgForAmount(500, 1000)`, `(500, 333)`, `(0, 1000)`, `(500, 0)`, `(-100, 200)`.

**Expected:**
- 0.5; 1.502 (3 decimals); 0; 0; 0.

### FN-SALE-008 · Margin and price for target margin

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Unit: __tests__/logic.test.ts | R1-SELL, R25-COST | pilot |

**Preconditions:** Cost ₹862.07/kg.

**Steps:**
1. `marginPct(1050, 862.07)`, `marginPct(1200, 862.07)`, `marginPct(0, 862.07)`.
2. `priceForMargin(862.07, 25)`, `(862.07, 0)`, `(862.07, 100)`.

**Expected:**
- 17.9; 28.16; 0 (no divide by zero).
- 1149.43; 862.07; 0 (100% or more has no price).

### FN-SALE-009 · Undo a sale puts stock back

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Unit: __tests__/logic.test.ts | R1-SELL | pilot |

**Preconditions:** TD-2.

**Steps:**
1. `deleteSale` on the Mackerel sale.

**Expected:**
- Sale removed; `remaining` of the Mackerel batch is 20 kg again; other sales unchanged.

### FN-SALE-010 · Last selling price is the latest sale by date

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R25-SELL | pilot |

**Preconditions:** Seer sold at ₹1,100 yesterday and ₹1,200 today; a restored backup adds a ₹1,000 sale dated last week at the end of the list.

**Steps:**
1. `lastSellingPrice(state, 'Seer')`; and for a fish never sold.

**Expected:**
- 1200 (latest date, not list order); null for a fish never sold.

### FN-SALE-011 · Floating-point weights don't leave stray stock

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Boundary | Manual | R1-SELL | pilot |

**Preconditions:** Seer batch 1 kg.

**Steps:**
1. Sell 0.1 kg ten times (or 0.25 + 0.25 + 0.5).

**Expected:**
- Every sale is accepted; `remaining` ends at exactly 0 and Seer leaves the stock list (no 0.000001 kg left, no "Only 0 kg" refusal on the last sale).
