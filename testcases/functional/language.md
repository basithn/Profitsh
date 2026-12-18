# Functional — Language and fish names

Source: `translate`, `missingKeys`, `LANGS` in `src/lib/i18n.ts`; `fishLabel` in `src/lib/fish.ts`.

### FN-I18N-001 · Tamil has every English key

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Localisation | Unit: __tests__/pilot.test.ts | R25-TAMIL | pilot |

**Preconditions:** None.

**Steps:**
1. `missingKeys('ta')`.

**Expected:**
- Empty list. Any new English text added without Tamil fails the unit test.

### FN-I18N-002 · Placeholders are filled; unknown ones are left as written

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Functional | Unit: __tests__/pilot.test.ts | R25-TAMIL | pilot |

**Preconditions:** None.

**Steps:**
1. `translate('en', 'onlyInStock', {qty: 9})`; `translate('ta', 'onlyInStock', {qty: 9})`; `translate('en', 'onlyInStock', {})`.

**Expected:**
- "Only 9 kg in stock"; Tamil text with 9; "Only {qty} kg in stock" when the value is missing.

### FN-I18N-003 · Fish labels in Tamil mode

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Localisation | Manual | R25-TAMIL | pilot |

**Preconditions:** None.

**Steps:**
1. `fishLabel('Seer','ta')`, `('seer','ta')`, `('Kingfish','ta')`, `('Seer','en')`.

**Expected:**
- "வஞ்சிரம் · Seer"; "வஞ்சிரம் · seer"; "Kingfish"; "Seer".

### FN-I18N-004 · Tamil wording is everyday spoken Tamil

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Localisation | Manual | R25-TAMIL | pilot |

**Preconditions:** Tamil mode. Reviewer: native Tamil speaker from the pilot market.

**Steps:**
1. Walk every screen, dialog and banner (Sell, Stock, Buy, Accounts, write-off, restore dialog, backup reminder).
2. Note any word that reads formal or bookish (for example கழித்துவிடு, திரும்பப் பெறு, கல்லாவில் இருக்க வேண்டியது).

**Expected:**
- Text reads like spoken shop Tamil, consistent with the sample-shop strings (சாம்பிள் கடை style) and the pitch deck fixes (அடக்கம் for cost).

**Notes:** Open item from 17 Dec: the main dictionary is still the formal first draft.

### FN-I18N-005 · Dates follow the phone's language

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Localisation | Manual | R25-TAMIL | pilot |

**Preconditions:** App in Tamil. Phone language English, then Tamil.

**Steps:**
1. Look at dates on Stock and Accounts in each phone language.

**Expected:**
- Desired: month names match the app language.

**Notes:** `fmtDate` uses the phone's locale, so with the phone in English the Tamil app shows "18 Dec" (observation O-08).
