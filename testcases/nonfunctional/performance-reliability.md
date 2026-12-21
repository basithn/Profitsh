# Non-functional — Performance, reliability, accessibility

### NFR-PERF-001 · Screens stay quick with a month of busy books

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Performance | Manual | RV-F3 | pilot |

**Preconditions:** Low-end Android phone (2–3 GB RAM). Restore a backup with 30 days of busy trading (about 150 sales a day).

**Steps:**
1. Switch between all four tabs; type a weight on Sell; save a sale.

**Expected:**
- Tab switch and typing respond within about 0.5 s; saving a sale shows the banner within 1 s.

### NFR-PERF-002 · Screens stay usable with 6 and 12 months of books

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Performance | Manual | RV-F3 | pilot |

**Preconditions:** As NFR-PERF-001 with 6 months, then 12 months of books.

**Steps:**
1. Repeat NFR-PERF-001. Measure time to open the app.

**Expected:**
- Same targets as NFR-PERF-001; app opens within 3 s.

**Notes:** Known issue RV-F3: stock is recomputed from all history (`remaining` loops over every sale for every batch). Review timings on a desktop: 8 ms (1 month), 807 ms (6 months), 4.2 s (12 months); a phone is slower. Expected to fail at 6+ months until fixed.

### NFR-PERF-003 · App start time

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Performance | Manual | R25-STORAGE | pilot |

**Preconditions:** TD-2 and a 3-month book.

**Steps:**
1. Cold start (force-stop first) 5 times; measure with `adb shell am start -W com.profitsh.fishledger/.MainActivity`.

**Expected:**
- Sell is usable within 2 s on a mid-range phone.

### NFR-REL-001 · No crash on any screen with odd but valid data

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Reliability | Manual | RV-F2 | pilot |

**Preconditions:** Books with: a fish name of 60 characters, Tamil-only fish name, a sale of 0.001 kg, a price of ₹99,999, an expense note of 200 characters.

**Steps:**
1. Visit every screen and share the summary.

**Expected:**
- No crash; long text wraps or truncates without overlapping buttons.

### NFR-REL-002 · App recovers from an error on a screen

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Reliability | Manual | RV-F2 | pilot |

**Preconditions:** TD-BAD restored (or any data that makes a screen throw).

**Steps:**
1. Open the app.

**Expected:**
- An error screen with a way out (for example Restore from file) instead of a crash loop.
- Damaged books already on the phone open with the load-error banner (as UI-NAV-005), not a crash.
- If a screen still fails to draw: "Something went wrong on this screen. Your saved books are safe." with Try again and Restore from file; other tabs still open.

**Notes:** Fixed on `claude/pilot-data-fixes` as part of RV-F2: books with broken records count as unreadable, and each tab has an error screen. To see the error screen on purpose you need a debug build that throws in a screen. Damaged books on the phone opened with the banner, no crash, on the emulator run 50770158337 (21 Dec 2026, Android 14 emulator, `Emulator.yml`); the error screen itself was not triggered.

### NFR-REL-003 · Works fully offline

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P1 | Reliability | Manual | R25-STORAGE | pilot |

**Preconditions:** Airplane mode on for a whole day.

**Steps:**
1. Run E2E-FLOW-001 offline.

**Expected:**
- Everything works; only sharing a backup needs a receiving app (WhatsApp sends when online).

### NFR-REL-004 · App sent to background mid-entry

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Reliability | Manual | R25-SELL | pilot |

**Preconditions:** TD-1.

**Steps:**
1. On Sell, pick fish, type weight; press Home; open another heavy app (camera); come back.

**Expected:**
- Saved data intact; a half-typed sale may be lost (not saved), but nothing is saved twice and no crash.

### NFR-REL-005 · Phone date or time changed by the owner

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Reliability | Manual | R1-REPORT | pilot |

**Preconditions:** TD-2.

**Steps:**
1. Set phone date one day back, record a sale; set it right.

**Expected:**
- Sale appears under yesterday in Accounts; today's figures unaffected; no crash.

### NFR-A11Y-001 · Touch targets and text size

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P2 | Usability | Manual | R25-TAMIL | pilot |

**Preconditions:** Phone font size set to largest and display size to large.

**Steps:**
1. Visit every screen in English and Tamil; tap every chip and button.

**Expected:**
- Buttons and chips at least 44–48 dp tall and easy to hit with a wet finger; text doesn't overlap or get cut so a label can't be read; To collect amount stays readable.

### NFR-A11Y-002 · Colour is not the only signal

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Usability | Manual | R25-COST | pilot |

**Preconditions:** Android colour-correction (deuteranomaly) on, or grayscale.

**Steps:**
1. Look at price pills on Sell and freshness pills on Stock.

**Expected:**
- Each pill has words (Good price / Low margin / Below cost; days left), so meaning is clear without colour.

### NFR-A11Y-003 · Readable in bright sunlight

| Priority | Type | Automation | Trace | Build |
|---|---|---|---|---|
| P3 | Usability | Manual | R25-SELL | pilot |

**Preconditions:** Outdoor counter, midday, phone brightness auto.

**Steps:**
1. Record a sale and read To collect.

**Expected:**
- Amount and buttons readable; note any low-contrast text.
