# UI — Buy screen

Source: `src/screens/Buy.tsx`. Rules behind it: `functional/purchase-landed-cost.md`.

### UI-BUY-001 · Buy form opens on today with one empty fish line

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | UI | Manual | R1-BUY | pilot |

**Preconditions:** TD-0.

**Steps:**
1. Open Buy.

**Expected:**
- "Harbor purchase" card with date "Today · <date>", next-day arrow disabled.
- Field "Harbor / supplier (optional)" with hint "e.g. Kasimedu".
- One card "Fish #1" with no Remove button.
- Fish chips: the 14 common fish (Seer, Red snapper, Trevally, Pomfret, Anchovy, Sardine, Mackerel, Squid, Prawn, Crab, Sea bass, Silver whiting, Barracuda, Indian salmon).
- "Save to cold room" disabled. Total spend ₹0.

### UI-BUY-002 · Record TD-1 and land on Stock

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual + Unit: __tests__/logic.test.ts | R1-BUY | pilot |

**Preconditions:** TD-0.

**Steps:**
1. Harbor "Kasimedu". Fish #1: tap Seer chip, Quantity 10, Price 800.
2. Tap "+ Add another fish". Fish #2: tap Mackerel, Quantity 20, Price 180.
3. Trip costs 900.
4. Tap "Save to cold room".

**Expected:**
- Picking Seer fills "Keeps for (days)" with 2; Mackerel with 1.
- Fish #1 chips: Landed cost / kg ₹862.07, Line total ₹8,000. Fish #2: ₹193.97, ₹3,600.
- Total spend ₹12,500.
- After saving the app switches to Stock showing both fish; the Buy form is reset when opened again (one empty line, today).

### UI-BUY-003 · Lot total price mode

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R25-BUY | pilot |

**Preconditions:** TD-0.

**Steps:**
1. Fish #1: Prawn, tap "Total for the lot", Quantity 5, Lot total 1900.
2. Save to cold room.

**Expected:**
- Price field label changes to "Lot total (₹)".
- Landed cost / kg ₹380 (no trip costs); Line total ₹1,900; Total spend ₹1,900.
- Stock: Prawn 5 kg, cost ₹380/kg.

### UI-BUY-004 · Trip costs move landed cost and help text is shown

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual + Unit: __tests__/logic.test.ts | R1-BUY | pilot |

**Preconditions:** TD-0. Fish #1 Seer 10 kg at 800.

**Steps:**
1. Leave trip costs empty, then type 500.

**Expected:**
- Empty: landed ₹800. With 500: landed ₹850 (all trip cost on the only fish).
- Help text: "Shared across the fish above by their value, so profit shows the true cost."

### UI-BUY-005 · Typed fish name is tidied and remembered

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R25-BUY | pilot |

**Preconditions:** TD-0.

**Steps:**
1. Fish #1: type "  kingfish   large " in Fish name, Quantity 3, Price 500, Keeps for 3. Save.
2. Open Buy again.

**Expected:**
- Stock shows "Kingfish large" (trimmed, single spaces, first letter capital).
- On Buy, "Kingfish large" is now the first chip (this shop's fish come before the common list); tapping it fills Keeps for 3.

### UI-BUY-006 · Case-different names make separate fish

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Boundary | Manual | R25-BUY | pilot |

**Preconditions:** TD-1.

**Steps:**
1. Buy, type "SEER" (capitals) 2 kg at 800, save.
2. Open Stock and Sell.

**Expected:**
- Desired: the purchase joins the existing Seer stock.

**Notes:** Today the app makes a second fish "SEER" (name tidy-up only capitalises the first letter). Observation O-04.

### UI-BUY-007 · Lines without name, weight or price are left out

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Negative | Manual | R1-BUY | pilot |

**Preconditions:** TD-0.

**Steps:**
1. Fish #1: Seer 10 kg at 800.
2. Add Fish #2: Mackerel, Quantity 20, no price.
3. Save to cold room.

**Expected:**
- Fish #2 shows no landed / line total chips. Total spend ₹8,000.
- Only Seer is saved. No message says that Fish #2 was skipped.

**Notes:** Silent skip is current behaviour; consider a warning (observation O-05).

### UI-BUY-008 · Save disabled with no complete line

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Negative | Manual | R1-BUY | pilot |

**Preconditions:** TD-0.

**Steps:**
1. Try: name only; name + quantity; quantity + price with no name; quantity 0.

**Expected:**
- "Save to cold room" stays disabled in every case.

### UI-BUY-009 · Remove a fish line

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R1-BUY | pilot |

**Preconditions:** TD-0.

**Steps:**
1. Fill Fish #1 Seer and Fish #2 Mackerel.
2. Tap Remove on Fish #1.

**Expected:**
- Remove shows only when there are 2+ lines.
- After removing, the remaining card is "Fish #1" with the Mackerel values; Total spend recalculates.

### UI-BUY-010 · Record a purchase for an earlier day

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R1-BUY | pilot |

**Preconditions:** TD-0.

**Steps:**
1. Tap the previous-day arrow twice.
2. Enter Mackerel 10 kg at 180, keeps 1 day. Save.
3. Open Stock and Accounts > Day for that date.

**Expected:**
- Title shows the date two days back (no "Today"); next arrow is enabled and stops at today.
- Stock: Mackerel "bought <2 days ago>", pill "Expired 1d ago" (use by = purchase day + 1).
- Accounts on that past day: bought 10 kg.

### UI-BUY-011 · Shelf-life field boundaries

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Boundary | Manual + Unit: __tests__/logic.test.ts | R1-BUY | pilot |

**Preconditions:** TD-0. Type a new fish name (no default shelf life).

**Steps:**
1. Save one line each with Keeps for: empty, 0, 0.4, 3.6, 30.

**Expected:**
- Empty → 2 days. 0 → 2 days. 0.4 → 1 day. 3.6 → 4 days. 30 → 30 days.

**Notes:** 0 becoming 2 (not 1) is current behaviour; minimum is 1 day.

### UI-BUY-012 · Last used shelf life becomes the default

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R25-BUY | pilot |

**Preconditions:** TD-0.

**Steps:**
1. Buy Seer with Keeps for 3 (instead of the default 2). Save.
2. Open Buy, tap Seer.

**Expected:**
- Keeps for is pre-filled with 3.
- A value already typed is not overwritten when the chip is tapped.

### UI-BUY-013 · Buy screen in Tamil

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Localisation | Manual | R25-TAMIL | pilot |

**Preconditions:** Language தமிழ்.

**Steps:**
1. Open Buy and fill one line.

**Expected:**
- Labels and buttons in Tamil; fish chips "வஞ்சிரம் · Seer", "நெத்திலி · Anchovy" etc.
- A typed fish not in the common list shows as typed.
