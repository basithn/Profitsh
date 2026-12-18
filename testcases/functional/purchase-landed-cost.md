# Functional — Purchase and landed cost

Source: `addPurchase`, `landedCosts`, `normName`, `knownVarieties` in `src/lib/logic.ts`; `SEED_FISH`, `seedShelfLife` in `src/lib/fish.ts`.

### FN-BUY-001 · Trip costs are shared by purchase value

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Unit: __tests__/logic.test.ts | R1-BUY | pilot |

**Preconditions:** Lines Seer 10 kg × ₹800 and Mackerel 20 kg × ₹180; trip costs ₹900.

**Steps:**
1. Call `landedCosts(lines, 900)`.

**Expected:**
- Seer gets ₹900 × 8000 / 11600 = ₹620.69 → ₹862.07/kg; Mackerel ₹279.31 → ₹193.97/kg.
- Landed value adds back to purchase value + trip costs (₹12,500, within rounding of 0.1).

### FN-BUY-002 · No prices: trip costs shared by weight

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Boundary | Manual | R1-BUY | pilot |

**Preconditions:** Lines A 10 kg × ₹0 and B 30 kg × ₹0; trip costs ₹400.

**Steps:**
1. Call `landedCosts`.

**Expected:**
- A ₹10/kg, B ₹10/kg (₹100 and ₹300 by weight).

**Notes:** The Buy screen never sends a ₹0 line (it is not a valid line), so this guards the function only.

### FN-BUY-003 · A zero-kg line keeps its raw price

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Boundary | Manual | R1-BUY | pilot |

**Preconditions:** Lines A 0 kg × ₹500, B 10 kg × ₹100, trip costs ₹200.

**Steps:**
1. Call `landedCosts`.

**Expected:**
- A stays ₹500 (no divide by zero); B ₹120.

### FN-BUY-004 · addPurchase creates one trip and one batch per line

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Unit: __tests__/logic.test.ts | R1-BUY | pilot |

**Preconditions:** TD-0 state; purchase dated today 06:00 with TD-1 lines.

**Steps:**
1. Call `addPurchase`.

**Expected:**
- One trip {harbor "Kasimedu", extraCost 900}; two batches sharing its tripId with unique ids.
- Each batch: qty, rawCostPerKg as entered; costPerKg = landed; purchasedAt = given date.
- expiresAt = local midnight of the purchase day + shelf-life days (Seer 20 Dec 00:00, Mackerel 19 Dec 00:00 for an 18 Dec buy).
- Input state is not changed (new object returned).

### FN-BUY-005 · Shelf life defaults are remembered per fish

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R25-BUY | pilot |

**Preconditions:** Settings with no default shelf life.

**Steps:**
1. `addPurchase` with Seer keeps 3 days.

**Expected:**
- `settings.defaultShelfLife.Seer` = 3. A later purchase with 2 days overwrites it with 2.

### FN-BUY-006 · Fish name tidy-up

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Boundary | Manual | R25-BUY | pilot |

**Preconditions:** None.

**Steps:**
1. `normName("  red   snapper ")`, `normName("seer")`, `normName("SEER")`, `normName("இறால்")`.

**Expected:**
- "Red snapper", "Seer", "SEER", "இறால்" (non-Latin text unchanged).

**Notes:** "SEER" ≠ "Seer" makes two fish (observation O-04).

### FN-BUY-007 · Fish choice list: shop's own fish first, then the common list

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R25-BUY | pilot |

**Preconditions:** State with batches of "Kingfish" and "Seer".

**Steps:**
1. Open Buy (uses `knownVarieties` + `SEED_FISH`).

**Expected:**
- Chips start with Kingfish, Seer (sorted), then the other 13 common fish; Seer is not listed twice, even if typed "seer".

### FN-BUY-008 · Common fish shelf-life seeds

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Functional | Manual | R25-BUY | pilot |

**Preconditions:** None.

**Steps:**
1. `seedShelfLife` for each `SEED_FISH` entry and for "seer" (lower case) and "Kingfish".

**Expected:**
- 2 days: Seer, Red snapper, Trevally, Pomfret, Squid, Sea bass, Barracuda, Indian salmon. 1 day: Anchovy, Sardine, Mackerel, Prawn, Crab, Silver whiting.
- "seer" → 2 (case-insensitive); "Kingfish" → undefined.
