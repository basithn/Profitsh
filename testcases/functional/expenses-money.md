# Functional — Shop expenses and money format

Source: `addExpense`, `deleteExpense`, `EXPENSE_CATEGORIES`, `fmtMoney` in `src/lib/money.ts`.

### FN-MONEY-001 · Add an expense

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Unit: __tests__/pilot.test.ts | R25-ACCOUNTS | pilot |

**Preconditions:** TD-0.

**Steps:**
1. `addExpense` {category 'ice', amount 199.999, note "  morning ice "}.
2. `addExpense` {category 'rent', amount 500, note "   "}.

**Expected:**
- First: amount 200 (2 decimals), note "morning ice". Second: no note field.
- Categories available: ice, covers, wages, rent, power, other.

### FN-MONEY-002 · Expense amount must be above zero

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Negative | Unit: __tests__/pilot.test.ts | R25-ACCOUNTS | pilot |

**Preconditions:** TD-0.

**Steps:**
1. `addExpense` with amount 0, -5, NaN.

**Expected:**
- Error "Enter the amount"; state unchanged.

### FN-MONEY-003 · Delete an expense

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Manual | R25-ACCOUNTS | pilot |

**Preconditions:** Two expenses.

**Steps:**
1. `deleteExpense` with the first id; then with an unknown id.

**Expected:**
- First removed, second kept. Unknown id: list unchanged.

### FN-MONEY-004 · Indian digit grouping, whole rupees

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Functional | Unit: __tests__/pilot.test.ts | R25-ACCOUNTS | pilot |

**Preconditions:** None.

**Steps:**
1. `fmtMoney` of 0, 999, 1000, 12500.1, 100000, 1234567, 259.5, -1500.5; and 1680 with currency "Rs".

**Expected:**
- ₹0, ₹999, ₹1,000, ₹12,500, ₹1,00,000, ₹12,34,567, ₹260, -₹1,501; Rs1,680.
- Same output on any phone language (does not use the phone's number format).
