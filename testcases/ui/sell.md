# UI — Sell screen

Source: `src/screens/Sell.tsx`. Rules behind it: `functional/sale-fifo-pricing.md`.

### UI-SELL-001 · Empty stock message

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | UI | Manual | R25-SELL | pilot |

**Preconditions:** TD-0.

**Steps:**
1. Open Sell.

**Expected:**
- "Nothing in stock to sell." is shown in the Record a sale card. No fish chips, no Save button.
- Today's sales card shows "No sales yet today."

### UI-SELL-002 · Fish chips list only fish in stock, with kg left

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R25-SELL, R1-STOCK | pilot |

**Preconditions:** TD-1.

**Steps:**
1. Open Sell.

**Expected:**
- Chips "Mackerel · 20kg" and "Seer · 10kg", in order of nearest expiry (Mackerel first, it keeps 1 day).
- A fish written off or sold to 0 kg has no chip.

### UI-SELL-003 · Picking a fish fills the last selling price

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual + Unit: __tests__/logic.test.ts | R25-SELL | pilot |

**Preconditions:** TD-2 (Seer last sold at ₹1,200).

**Steps:**
1. Tap the Seer chip.
2. Tap the Mackerel chip.
3. Buy a new fish (e.g. Prawn 5 kg at ₹380) and tap its chip on Sell.

**Expected:**
- Seer: Price field shows 1200. Mackerel: 240.
- Prawn (never sold): Price field is empty.
- Any earlier "✓ Saved…" banner disappears when a chip is tapped.

### UI-SELL-004 · Weight chips set the weight

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R25-SELL | pilot |

**Preconditions:** TD-1. Seer selected, By weight mode.

**Steps:**
1. Tap each weight chip in turn: ¼, ½, ¾, 1, 1½, 2, 3, 5 kg.
2. Type 1.25 in Weight (kg).

**Expected:**
- Each chip puts its value in Weight (kg): 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 5, and only that chip is highlighted.
- After typing 1.25 no weight chip is highlighted.

### UI-SELL-005 · Sell by amount shows the kg it buys

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual + Unit: __tests__/pilot.test.ts | R25-SELL | pilot |

**Preconditions:** TD-1. Seer selected.

**Steps:**
1. Tap "By amount".
2. Type Amount 500 and Price 1000.
3. Change Price to 333.

**Expected:**
- Weight chips are hidden; Amount (₹) field replaces Weight (kg).
- "= 0.5 kg" under the fields; To collect ₹500.
- After price 333: "= 1.502 kg"; To collect ₹500 (₹500.17 rounded to whole rupees).

### UI-SELL-006 · Comma as decimal separator is accepted

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Boundary | Manual | R25-SELL | pilot |

**Preconditions:** TD-1. Phone keyboard that types a comma on the decimal pad.

**Steps:**
1. Pick Seer, type Weight "1,5" and Price "1000".

**Expected:**
- To collect shows ₹1,500 (1,5 read as 1.5 kg).

### UI-SELL-007 · Cost hidden by default; colour price check only

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R25-COST | pilot |

**Preconditions:** Fresh install, then TD-1. Show cost never tapped. Target margin 25%.

**Steps:**
1. Pick Seer, weight 1.
2. Type price 800, then 1050, then 1200.

**Expected:**
- Top right link reads "👁 Show cost". No Cost / kg, Break-even, margin or profit figures anywhere on the screen.
- Price 800: red pill "Below cost". 1050: amber "Low margin" (17.9% < 25%). 1200: green "Good price" (28.16%).
- No pill while the price is empty or 0.

### UI-SELL-008 · Show cost reveals cost chips and tapping a chip sets the price

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R25-COST, R1-SELL | pilot |

**Preconditions:** TD-1. Target margin 25%. Seer selected, weight 1, price 1050.

**Steps:**
1. Tap "👁 Show cost".
2. Tap the "Break-even" chip.
3. Tap the "Price for 25%" chip.

**Expected:**
- Link changes to "🙈 Hide cost". Chips: Cost / kg ₹862.07, Break-even ₹862.07, Price for 25% ₹1149.43, and "Tap a price to use it."
- With price 1050: Margin 17.9%, Profit ₹188.
- After Break-even: Price field = 862.07, Profit ₹0, pill "Low margin".
- After Price for 25%: Price = 1149.43, Margin 25%, pill "Good price".

### UI-SELL-009 · Show / hide cost choice is remembered after restart

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R25-COST, R25-STORAGE | pilot |

**Preconditions:** TD-1, cost hidden.

**Steps:**
1. Tap "👁 Show cost".
2. Close and reopen the app.
3. Tap "🙈 Hide cost", close and reopen.

**Expected:**
- After step 2 the link reads "🙈 Hide cost" and cost chips show once a fish is picked.
- After step 3 cost is hidden again.

### UI-SELL-010 · Cleaning charge chips and custom amount

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R25-SELL | pilot |

**Preconditions:** TD-1. Seer, weight 1, price 1000.

**Steps:**
1. Tap the ₹30 cleaning chip.
2. Type 45 in the field under the chips.
3. Tap the "—" chip.

**Expected:**
- Chips shown: —, ₹20, ₹30, ₹50, ₹100.
- ₹30: To collect ₹1,030. Typed 45: ₹1,045, no chip highlighted. "—": field shows 0, "—" highlighted, To collect ₹1,000.

### UI-SELL-011 · Payment is Cash or UPI only, Cash by default

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual + Unit: __tests__/pilot.test.ts | R25-SELL, R25-NOCREDIT | pilot |

**Preconditions:** TD-1.

**Steps:**
1. Pick Seer. Look at "Paid by".
2. Tap UPI, weight 1, price 1000, Save sale.
3. Look at "Paid by" again.

**Expected:**
- Exactly two options: Cash and UPI. No Credit option anywhere on the screen.
- Cash is selected at first.
- Today's sales row ends with "· UPI".
- After saving, Paid by is back to Cash.

### UI-SELL-012 · Save a sale: banner, reset, stock and today's list update

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R1-SELL, R25-SELL | pilot |

**Preconditions:** TD-1.

**Steps:**
1. Pick Seer, tap 1 kg, price 1200, cleaning ₹30, Cash.
2. Tap Save sale.
3. Open Stock.

**Expected:**
- Green banner: "✓ Saved: Seer 1 kg · ₹1,230".
- Weight, amount and cleaning fields clear; Seer stays selected; price stays 1200; Paid by back to Cash.
- Seer chip now reads "Seer · 9kg".
- Today's sales top row: "Seer · 1 kg @ ₹1200" and "₹1,230 (+₹30) · Cash".
- Stock shows Seer 9 kg.

### UI-SELL-013 · Save button disabled until the sale is complete

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Negative | Manual | R1-SELL | pilot |

**Preconditions:** TD-1. Seer selected.

**Steps:**
1. Leave weight empty, price 1000.
2. Weight 1, price empty.
3. Weight 0, price 1000.
4. Weight 1, price 0.

**Expected:**
- Save sale is disabled (greyed, does nothing) in all four cases.
- To collect is not shown when weight or price is 0 or empty.

### UI-SELL-014 · More than in stock: warning and Save disabled

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Negative | Manual + Unit: __tests__/logic.test.ts | R1-SELL | pilot |

**Preconditions:** TD-1 (Seer 10 kg).

**Steps:**
1. Pick Seer, type weight 10.5, price 1000.
2. Change weight to 10.

**Expected:**
- Red text "Only 10 kg in stock"; Save sale disabled; margin and profit chips hidden.
- At 10 kg the warning goes away and Save is enabled; saving leaves Seer with no chip.

### UI-SELL-015 · Today's sales: newest first, today only

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R25-SELL | pilot |

**Preconditions:** TD-2 recorded today; one sale recorded yesterday (set phone date back one day, sell, set it back to today).

**Steps:**
1. Open Sell.

**Expected:**
- Today's sales lists only today's two sales, newest first (Mackerel above Seer).
- Yesterday's sale is not listed.
- With cost shown, each row adds "· Profit ₹…" (Seer ₹338, Mackerel ₹92).

### UI-SELL-016 · Undo a sale returns the fish to stock

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Manual | R1-SELL | pilot |

**Preconditions:** TD-2.

**Steps:**
1. In Today's sales, tap Undo on the Mackerel row.
2. In the dialog "Undo this sale?" / "The fish goes back into stock." tap Cancel.
3. Tap Undo again and choose Undo.
4. Open Stock and Accounts > Day.

**Expected:**
- Cancel keeps the sale.
- Undo removes the row; Mackerel chip shows 20kg again; Stock Mackerel 20 kg.
- Accounts: UPI ₹0, fish sales ₹1,200.

### UI-SELL-017 · Price check follows the target margin setting

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R25-COST | pilot |

**Preconditions:** TD-1. Seer, weight 1, price 1050.

**Steps:**
1. Accounts > Settings: Target margin % = 15. Back to Sell and repeat the entry.
2. Set Target margin % = 25 and repeat.

**Expected:**
- At 15%: pill "Good price" (17.9% ≥ 15%); Price for 15% chip ₹1014.2.
- At 25%: pill "Low margin".

### UI-SELL-018 · Expired stock is still offered and sold first

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R1-SELL, R1-STOCK | pilot |

**Preconditions:** Buy Mackerel 5 kg at ₹180 dated 3 days ago (keeps 1 day), and Mackerel 5 kg at ₹200 today.

**Steps:**
1. Open Sell, pick Mackerel, show cost, weight 1.

**Expected:**
- Chip "Mackerel · 10kg" (expired kg included).
- Cost / kg ₹180: the expired batch is used first.

**Notes:** Matches FIFO as coded. Open question O-02: should expired fish be sellable without a warning? See known-issues.

### UI-SELL-019 · Sell screen in Tamil

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Localisation | Manual | R25-TAMIL | pilot |

**Preconditions:** TD-1. Accounts > Settings > Language = தமிழ்.

**Steps:**
1. Open Sell, pick Seer, record a 1 kg sale.

**Expected:**
- All labels, pills, banner and buttons in Tamil (fallback to English only where the dictionary has no entry).
- Fish chips read "வஞ்சிரம் · Seer · 10கிலோ"-style: Tamil name, then the stored English name.
- Text is not cut off in chips or buttons on a 360 dp wide phone.
