# Profitsh – Product Roadmap (Brainstorm)

_Status: draft for discussion · Nov 2026 · Validate with the shop-owner questionnaire ([shop-owner-questionnaire.md](../../03_Research/Questionnaire/shop-owner-questionnaire.md)) before building Phase 2+._

_Working copy with scoring, timeline and status tracking: [Profitsh-Roadmap.xlsx](Profitsh-Roadmap.xlsx)._

---

## 1. Who we are building for

| Trait | What it means for the product |
|---|---|
| Not tech savvy | No menus, no settings hunts, no forms. One obvious action per screen. |
| Little English, some use a Tamil phone UI | **Tamil-first** UI. Fish shown by **photo + Tamil name**. Numbers and ₹ stay as they are (everyone reads them). |
| Restless, managing a haggling crowd | Recording a sale must take **≤ 3 taps / ≤ 5 seconds**, or it won't happen during the rush. |
| Selects, cuts and packs fish himself (or hands to a cutter) | Hands are **wet, bloody, slippery**. Big targets, nothing that needs precise taps, voice where it helps. |
| Crowded, dirty counter, no table for a laptop | Phone only. Works **one-handed, standing**, in sunlight. |
| Phone in a flip/wallet case in the shirt pocket | Phone comes out for seconds and goes back. App must **open straight to the action** and survive pocket touches. |
| Customers stand next to him | **Never show cost or margin in plain numbers** where a customer can read them. |

### Design rules (apply to every feature)

1. **Pocket to done in 5 seconds.** Open → tap fish → tap weight → done.
2. **Pictures before words.** Fish photo, colour, icon. Words in Tamil, English as small subtext.
3. **Thumb-sized targets** (min 56 dp), high contrast, readable in sunlight.
4. **Confirm by sound and vibration**, not by reading. ("வஞ்சிரம், 2 கிலோ, ₹1400 – சேவ் ஆச்சு")
5. **Undo, never "Are you sure?"** Dialogs slow the rush.
6. **Secret-safe screen.** Cost and floor price appear as colour (green/amber/red) or as a private code only the owner understands.
7. **Allow recording later.** If he can't log during the rush, the end-of-day flow must work out the gaps.
8. **Offline always.** Market signal is poor. Sync and backup run when the phone is online.

---

## 2. Where the app is today (v1)

- **Buy**: harbor trip entry, trip costs shared into landed cost per kg.
- **Stock**: batches, freshness badges, "sell first" alert, write-offs.
- **Sell**: FIFO cost, live margin, break-even and target-margin price chips.
- **Profit**: weekly P&L, per-variety margins, stock movement ledger.

**Gaps against the user profile:** English only, typed text and number fields everywhere, cost visible on the Sell screen, one sale = several field entries, no backup (phone lost = books lost), no credit book, no cash/UPI split.

---

## 3. Feature brainstorm (full list)

Grouped by the job the owner is trying to do. **Bold** = strongest candidates.

### A. Record a sale in the rush
- **Quick Sale screen as the home screen**: a grid of today's fish photos; tap → weight chips → price auto-filled from today's rate → saved.
- **Weight chips in local units**: ¼ kg (கால்), ½ kg (அரை), ¾ kg (முக்கால்), 1, 1½, 2, 3, 5 kg, plus a "custom" keypad.
- **Sell by amount**: "₹500 worth of Nethili" → app works out the kg from the rate.
- **Sell by heap (கூறு) or by piece** for small fish, crab and prawns, not only by kg.
- **Tamil voice entry**: hold a big mic button, say "வஞ்சிரம் ரெண்டு கிலோ ஆயிரத்து நானூறு". _Risk: market noise; test early._
- Home-screen widget and long-press app shortcut "+ Sale" so he skips opening the app.
- Last 5 sales with one-tap undo or edit.
- Bluetooth weighing-scale integration (reads the weight automatically). _Later; depends on which scales shops use._

### B. Hold the line while haggling
- **Secret floor price**: shows "can go down to" as a colour bar or a private code (e.g. owner picks a code word and the digits map to letters), never plain cost.
- **Bargain meter**: as he drags the price down, the screen goes green → amber → red at break-even, with a vibration at the floor.
- **Today's rate card**: set each fish's price once in the morning; every sale starts from it.
- Regular-customer price (fixed rate for hotels, mess, relatives).

### C. Counter flow: select, cut, pack, pay
- **Cleaning and cutting charge** as a one-tap add-on (whole / curry cut / fry cut / fillet / cleaned).
- **Weight before and after cleaning** (shows real yield; explains "why is my 1 kg only 700 g?").
- **Token / order slip**: each customer gets a number; cutter sees a queue on a second phone; owner sees which orders are paid and which are packed.
- Assign an order to a helper ("Murugan is cutting #12").
- Phone or WhatsApp pre-orders with a pickup time.

### D. Money: cash, UPI and credit (கடன்)
- **Payment mode per sale**: Cash / UPI / Credit, one tap.
- **Big UPI QR on screen** for the customer to scan (from the owner's own UPI ID).
- **Credit book (கடன் புத்தகம்)**: customer name or photo, amount owed, part payments, **WhatsApp reminder in Tamil** with one tap.
- **Supplier / agent credit book**: what he owes the harbor agent, due dates.
- **End-of-day cash tally (கல்லா கணக்கு)**: expected cash vs counted cash, UPI received, credit given.
- Daily shop expenses: ice, plastic covers, rent, electricity, helper wages and advances (batta).

### E. Stock, freshness and waste
- Morning "what's left" count with photo tiles (also fixes stock when sales weren't logged).
- **"Sell today" push alert at opening time**: "4 kg Paarai must go today. Drop price to ₹220?"
- Suggested discount for fish near expiry, with the margin effect shown as a colour.
- Drip/ice weight loss tracking (stock shrinks without a sale).
- Waste reasons with icons (spoiled, unsold, given free, byproduct sold).

### F. Record later: the "I had no time" safety net
- **End-of-day reconcile**: count what is left → app infers sold kg = opening + bought − left − waste. Owner enters total cash + UPI collected → app splits revenue across fish by today's rates.
- Lets a shop with **zero per-sale logging** still see profit. _Could be the single most important feature for this user._
- Family-member mode: son or daughter enters the harbor bill and the evening numbers from home.

### G. Buying smarter
- Photo of the harbor bill or auction chit (OCR later).
- Harbor price history per fish ("Vanjaram cost ₹650 last Sunday, ₹720 today").
- Suggested buy quantity from last 4 same-weekdays' sales.
- Season calendar: Sunday rush, **fishing-ban period (Apr–Jun, east coast)**, Purattasi month, festival days, so he can plan stock and price.

### H. Grow the business
- **Daily rate card to WhatsApp status and groups**: auto-made image with fish photos and Tamil prices.
- Regular-customer list (hotels, mess, homes) with order history.
- Simple monthly summary sent to WhatsApp as an image and voice note.

### I. Trust and safety
- **Automatic backup** to the owner's Google Drive. Restore on a new phone.
- PIN or fingerprint lock for the Profit and Credit screens only (not for Quick Sale).
- Multi-device: owner's phone + home phone see the same books.
- Pocket-safe: ignore touches while the screen is face-down or in the case.

---

## 4. Phased roadmap

Each phase has a goal, a short scope, and an exit metric. Order inside a phase is priority order. **Phase 2+ is provisional**: reshuffle after the questionnaire (see §6).

### Phase 0: Discover (now, 2–3 weeks)
- Run the questionnaire with **10–15 owners** across 3–4 markets (mix of small stalls and bigger shops; include at least 3 who use a Tamil phone UI).
- Spend **one busy morning** observing 2–3 shops (count taps that would be needed; note noise, hands, light).
- Test paper prototypes of the Quick Sale grid and the secret floor price.
- **Exit:** top 5 pains ranked by frequency; decision on per-sale logging vs end-of-day reconcile.

### Phase 1: Usable at the counter (Next ~6 weeks)
| # | Feature | Why first |
|---|---|---|
| 1 | Tamil-first UI + fish list with photos and Tamil names | Without this, nobody past the first demo uses it |
| 2 | Quick Sale home screen (fish grid → weight chips → auto price) | Core action must fit the rush |
| 3 | Today's rate card (set once each morning) | Removes price typing from every sale |
| 4 | Secret-safe price display (colour bar + optional code) | Today's Sell screen leaks cost to customers |
| 5 | End-of-day reconcile (count left + cash collected) | Works even when he logs nothing in the day |
| 6 | Auto backup to Google Drive | Phone in a wet pocket = high loss risk |
| 7 | Big touch targets, sunlight theme, sound + vibration confirm | Applies to all of the above |

**Exit metric:** median time to record a sale ≤ 5 s; ≥ 60 % of pilot shops have data on ≥ 5 of 7 days after 2 weeks.

### Phase 2: Money in, money out (~6 weeks)
1. Payment mode per sale (Cash / UPI / Credit) + big UPI QR
2. Customer credit book + Tamil WhatsApp reminder
3. Daily expenses (ice, covers, wages, rent) in the Profit view
4. End-of-day cash tally
5. Supplier / agent credit book

**Exit metric:** owners say they stopped (or reduced) the paper credit notebook; credit reminders sent per week.

### Phase 3: Counter flow and speed (~6–8 weeks)
1. Cleaning / cut-type add-on with charge
2. Sell by amount, by heap, by piece
3. Tamil voice entry (only if noise tests pass)
4. Token / order queue with helper assignment (second phone)
5. Home-screen widget + "+ Sale" shortcut
6. Weight before/after cleaning

**Exit metric:** share of sales logged during the rush (vs end of day) rises.

### Phase 4: Grow and plan (later)
- Daily rate card to WhatsApp status and groups
- Phone/WhatsApp pre-orders with pickup time
- Harbor price history and suggested buy quantity
- Season and festival calendar
- Multi-device sync (owner + family)
- Bluetooth scale, bill photo OCR

---

## 5. Riskiest assumptions (test these first)

| Assumption | Why it might be wrong | How we test |
|---|---|---|
| Owners will log sales during the rush | They may have zero free seconds | Observation + Q-G1; build end-of-day reconcile regardless |
| Profit is what they care about most | Credit (kadan) and cash shortfall may hurt more | Card sort (Section H of questionnaire) |
| Customers reading the screen is a real problem | Some may not care | Q-C4 + watch where customers stand |
| Tamil voice input works in a market | Shouting, auctions, engine noise | Record 30 s of audio at 3 shops; run it through Android's Tamil speech recognition |
| Owners trust a phone with their books | Fear of loss, tax, family seeing numbers | Q-I1, Q-I2 |
| Sale is by kg | Small fish sold by heap, crab/prawn by count | Q-C5 |

---

## 6. How questionnaire answers change this roadmap

| If most owners say… | Then… |
|---|---|
| "No time to touch the phone while selling" | Make end-of-day reconcile the **main** flow; Quick Sale becomes optional |
| "Credit is my biggest headache" | Pull the credit book into Phase 1 |
| "Customers watch my phone" | Secret floor price stays in Phase 1 and gets more design time |
| "Helpers / family do the accounts" | Move multi-device and family mode up |
| "I send voice notes, I don't type" | Prototype voice entry earlier, even if rough |
| "Most money comes by GPay now" | UPI QR + UPI tally move up; cash tally down |
| "I sell to hotels on fixed rates" | Regular-customer rates + credit book together |

---

## 7. Seed fish list (Tamil names, to ship with Phase 1)

வஞ்சிரம் Vanjaram (Seer) · சங்கரா Sankara (Red snapper) · பாறை Paarai (Trevally) · வாவல் Vaaval (Pomfret) · நெத்திலி Nethili (Anchovy) · மத்தி Mathi (Sardine) · கணவாய் Kanavai (Squid) · இறால் Eral (Prawn) · நண்டு Nandu (Crab) · கொடுவா Koduva (Sea bass) · கிளங்கான் Kilangan (Silver whiting) · விரால் Viral (Murrel) · சுறா Sura (Shark) · ஊளி Ooli (Barracuda) · திருக்கை Thirukkai (Ray) · காலா Kaala (Indian salmon)

_Let owners rename and add local names; names differ between markets. Get a native speaker to check spellings before shipping._
