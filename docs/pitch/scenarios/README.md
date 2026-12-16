# Owner pitch: a week of fish shop days in Profitsh

_Generated 16 Dec 2026 from `scenarios.json`. Every rupee below was computed with the app's own accounting code (v1.1, branch `claude/pilot-ready-v1-1`), so the numbers match what **Accounts → Day** shows if the same entries are made. Prices are illustrative._

## The shop

One-counter fish shop in a Chennai neighbourhood market, owner + 1 helper/cutter. Buys at Kasimedu early morning, sells at the counter, customers pay cash or UPI on the spot (no credit).

| Daily cost | Amount | How it is worked out |
|---|---:|---|
| Rent | ₹500 | ₹15,000 a month ÷ 30 |
| Helper / cutter wage | ₹700 | Paid daily; Sundays add two helpers at ₹500 |
| Carry covers (bags) | ₹1.50 each | About one per customer: ₹50 on a slow day, ₹350 on a Sunday |
| Display ice at the shop | ₹200 | Harbor ice for the trip is a trip cost, not this |
| Power | ₹120 | ₹3,600 a month ÷ 30 (freezer, lights) |
| Other | ₹80 | Water, newspaper / banana leaf, cleaning |
| **Total to open the shop** | **about ₹1,750** | before buying a single fish |

Trip costs on a normal day: transport ₹500, harbor ice ₹250, loading ₹150. The app spreads them over the fish by value, so each fish's **landed cost** includes them. Sell screen colours use a 20% target margin (set in Accounts → Settings; the app default is 25%).

## The week at a glance

| Day | Scenario | Takings | Net profit | What it shows |
|---|---|---:|---:|---|
| Tue 15 Dec | Slow day | ₹6,485 | **−₹218** | Every fish sold above cost, still a loss after rent and wages |
| Wed 16 Dec | Good day | ₹27,445 | **₹5,049** | Sold out, and the Day close shows the real profit after shop costs |
| Thu 17 Dec | Spoilage day | ₹20,325 | **−₹1,269** | A good morning wiped out by spoiled fish |
| Fri 18 Dec | Price spike: sells at the usual prices out of habit | ₹20,400 | **−₹600** | Selling out at old prices loses money; re-pricing saves the day |
| Fri 18 Dec | Price spike: re-prices when the sell screen turns red | ₹22,160 | **₹2,739** | Selling out at old prices loses money; re-pricing saves the day |
| Sat 19 Dec | Discount or throw: holds the price, throws the rest at night | ₹25,330 | **₹2,628** | Selling near break-even beats throwing fish away |
| Sat 19 Dec | Discount or throw: clears it from 5 pm near break-even | ₹27,320 | **₹4,618** | Selling near break-even beats throwing fish away |
| Sun 20 Dec | Sunday rush | ₹66,410 | **₹16,812** | Biggest day; cleaning charges and UPI need tracking |

_Each day is worked out on its own; the two-way days show both choices side by side._

## 1. A good weekday: almost everything sold

**Wednesday, 16 Dec · about 112 customers**

Normal supply at the harbor, normal prices. The owner buys 66 kg across five fish, sells all the one-day fish (mackerel, prawn, sardine) by noon and carries 1.5 kg of seer and trevally to tomorrow. About 60 of 112 customers pay for cleaning.

**At the harbor (05:30)**

| Fish | kg | Harbor rate | Landed cost/kg | Shelf life |
|---|---:|---:|---:|---:|
| Seer | 8 | ₹800 | ₹835 | 2 days |
| Trevally | 15 | ₹380 | ₹397 | 2 days |
| Mackerel | 20 | ₹180 | ₹188 | 1 day |
| Prawn | 8 | ₹380 | ₹397 | 1 day |
| Sardine | 15 | ₹120 | ₹125 | 1 day |

Fish ₹20,540 + trip costs ₹900 (transport ₹500, harbor ice ₹250, loading ₹150) = **₹21,440 paid at the harbor**.

**Shop expenses for the day**

Rent ₹500 · Wages ₹700 · Covers ₹170 · Ice ₹200 · Power ₹120 · Other ₹80 = **₹1,770**

| Fish sold | kg | Price/kg | Fish cost/kg | Sell screen | Cleaning |
|---|---:|---:|---:|---|---:|
| Sardine | 15 | ₹170 | ₹125 | 🟢 Good | ₹50 |
| Seer | 7.5 | ₹1,050 | ₹835 | 🟢 Good | ₹550 |
| Trevally | 14 | ₹480 | ₹397 | 🟠 Low margin | ₹450 |
| Mackerel | 20 | ₹240 | ₹188 | 🟢 Good | ₹250 |
| Prawn | 8 | ₹500 | ₹397 | 🟢 Good | ₹200 |

| Day close | |
|---|---:|
| Fish sales | ₹25,945 |
| Cleaning charges | ₹1,500 |
| Fish cost of what sold | −₹20,626 |
| Shop expenses | −₹1,770 |
| **Net profit** | **₹5,049** (18.4%) |
| Cash / UPI received | ₹15,450 / ₹11,995 |
| Cash that should be in the drawer | ₹13,680 |
| Fish left for tomorrow (at cost) | ₹814: 0.5 kg Seer, 1 kg Trevally |

**What the owner learns:** A full counter by noon feels like a great day, but the real number is what is left after rent, wages, ice, power and covers. The Day close shows that figure, plus how much of it should be in the cash drawer and how much came by UPI.

**Where Profitsh helps:** Buy: trip costs spread into landed cost per kg; Sell: weight chips, cleaning charge, Cash / UPI per sale; Accounts > Day: net profit after shop expenses, cash in drawer, UPI total; Stock: leftover seer and trevally carry to tomorrow with days left.

**Not in the app yet:** Daily rent, wages and power must be typed every day (no fixed daily costs).

## 2. A slow rainy day: fixed costs eat the margin

**Tuesday, 15 Dec · about 32 customers**

Heavy rain all morning. The owner bought the usual 51 kg before the rain started, but only 32 customers come. Late in the evening the owner cuts mackerel and sardine prices to move them. Rent, the helper's wage, ice and power are the same as on a busy day.

**At the harbor (05:30)**

| Fish | kg | Harbor rate | Landed cost/kg | Shelf life |
|---|---:|---:|---:|---:|
| Seer | 6 | ₹800 | ₹846 | 2 days |
| Trevally | 12 | ₹380 | ₹402 | 2 days |
| Mackerel | 15 | ₹180 | ₹190 | 1 day |
| Prawn | 6 | ₹380 | ₹402 | 1 day |
| Sardine | 12 | ₹120 | ₹127 | 1 day |

Fish ₹15,780 + trip costs ₹900 (transport ₹500, harbor ice ₹250, loading ₹150) = **₹16,680 paid at the harbor**.

**Shop expenses for the day**

Rent ₹500 · Wages ₹700 · Covers ₹50 · Ice ₹200 · Power ₹120 · Other ₹80 = **₹1,650**

| Fish sold | kg | Price/kg | Fish cost/kg | Sell screen | Cleaning |
|---|---:|---:|---:|---|---:|
| Seer | 1.5 | ₹1,050 | ₹846 | 🟠 Low margin | ₹110 |
| Mackerel | 4 | ₹240 | ₹190 | 🟢 Good | ₹40 |
| Trevally | 3 | ₹480 | ₹402 | 🟠 Low margin | ₹90 |
| Sardine | 3 | ₹170 | ₹127 | 🟢 Good | ₹20 |
| Prawn | 2 | ₹500 | ₹402 | 🟠 Low margin | ₹40 |
| Mackerel (evening) | 2 | ₹200 | ₹190 | 🟠 Low margin | ₹0 |
| Sardine (evening) | 2 | ₹150 | ₹127 | 🟠 Low margin | ₹0 |

| Day close | |
|---|---:|
| Fish sales | ₹6,185 |
| Cleaning charges | ₹300 |
| Fish cost of what sold | −₹5,053 |
| Shop expenses | −₹1,650 |
| **Net loss** | **−₹218** (-3.36%) |
| Cash / UPI received | ₹4,380 / ₹2,105 |
| Cash that should be in the drawer | ₹2,730 |
| Fish left for tomorrow (at cost) | ₹11,627: 9 kg Mackerel, 4 kg Prawn, 7 kg Sardine, 4.5 kg Seer, 9 kg Trevally |

**What the owner learns:** Every fish sold above its cost, yet the day ended in a loss, because the shop costs about ₹1,650 a day to open whatever the weather. The Day close shows the loss the same evening, and Stock shows ₹10,000+ of fish that must sell tomorrow, so the owner can buy less at the harbor next morning.

**Where Profitsh helps:** Accounts > Day: loss shown after shop expenses, not just fish margin; Stock: sell-first list and days left for the carried-over fish; Sell: price colour still shows the evening cut is above cost.

**Not in the app yet:** No "sales needed today to cover shop costs" figure; break-even on Sell covers fish cost only; No fixed daily costs, so a slow day's rent and wages are easy to forget to enter.

## 3. Spoilage: a power cut and short ice

**Thursday, 17 Dec · about 83 customers**

A good morning, then a four-hour power cut from 2 pm and the ice delivery runs short. By evening the leftover prawns, sardines and the rest of the mackerel have gone soft. One kg of mackerel is given free to a regular. The owner buys two extra ice blocks in a hurry.

**At the harbor (05:30)**

| Fish | kg | Harbor rate | Landed cost/kg | Shelf life |
|---|---:|---:|---:|---:|
| Seer | 6 | ₹800 | ₹836 | 2 days |
| Trevally | 12 | ₹380 | ₹397 | 2 days |
| Mackerel | 18 | ₹180 | ₹188 | 1 day |
| Prawn | 10 | ₹380 | ₹397 | 1 day |
| Sardine | 15 | ₹120 | ₹125 | 1 day |
| Squid | 6 | ₹320 | ₹334 | 2 days |

Fish ₹20,120 + trip costs ₹900 (transport ₹500, harbor ice ₹250, loading ₹150) = **₹21,020 paid at the harbor**.

**Shop expenses for the day**

Rent ₹500 · Wages ₹700 · Covers ₹120 · Ice ₹600 · Power ₹120 · Other ₹80 = **₹2,120**

| Fish sold | kg | Price/kg | Fish cost/kg | Sell screen | Cleaning |
|---|---:|---:|---:|---|---:|
| Sardine | 9 | ₹170 | ₹125 | 🟢 Good | ₹40 |
| Seer | 5.5 | ₹1,050 | ₹836 | 🟢 Good | ₹380 |
| Mackerel | 14 | ₹240 | ₹188 | 🟢 Good | ₹160 |
| Trevally | 10 | ₹480 | ₹397 | 🟠 Low margin | ₹280 |
| Prawn | 5 | ₹500 | ₹397 | 🟢 Good | ₹140 |
| Squid | 3 | ₹420 | ₹334 | 🟢 Good | ₹100 |

Written off: 5 kg Prawn (spoiled, power cut, freezer off); 6 kg Sardine (spoiled, power cut, ice short); 3 kg Mackerel (spoiled, power cut, ice short); 1 kg Mackerel (given free, given to a regular customer); 2 kg Squid (spoiled, power cut).

| Day close | |
|---|---:|
| Fish sales | ₹19,225 |
| Cleaning charges | ₹1,100 |
| Fish cost of what sold | −₹15,316 |
| Wastage loss | −₹4,158 |
| Shop expenses | −₹2,120 |
| **Net loss** | **−₹1,269** (-6.24%) |
| Cash / UPI received | ₹12,180 / ₹8,145 |
| Cash that should be in the drawer | ₹10,060 |
| Fish left for tomorrow (at cost) | ₹1,546: 0.5 kg Seer, 2 kg Trevally, 1 kg Squid |

**What the owner learns:** The morning made money; the afternoon gave it all back. Writing off spoiled fish with a reason shows exactly how much the power cut cost, and the pattern (prawns and sardines go first) tells the owner to buy short-life fish in smaller lots or keep a backup for ice.

**Where Profitsh helps:** Stock: write off any time with a reason (spoiled, expired, unsold, given free); Accounts > Day: wastage loss as its own line, separate from shop expenses; Stock: shelf life and "sell today" badges for one-day fish.

**Not in the app yet:** No reason-wise wastage summary across the week or month (reasons are saved but not totalled).

## 4. Harbor price spike: selling at the old price loses money

**Friday, 18 Dec · about 82 customers**

A rough-sea warning keeps many boats in. Harbor prices jump: seer ₹800 → ₹1,000, prawn ₹380 → ₹480, trevally ₹380 → ₹470, mackerel ₹180 → ₹220, sardine ₹120 → ₹150. The owner buys less (47 kg). Two ways the day can go.

**At the harbor (05:30)**

| Fish | kg | Harbor rate | Landed cost/kg | Shelf life |
|---|---:|---:|---:|---:|
| Seer | 6 | ₹1,000 | ₹1,049 | 2 days |
| Trevally | 10 | ₹470 | ₹493 | 2 days |
| Mackerel | 15 | ₹220 | ₹231 | 1 day |
| Prawn | 6 | ₹480 | ₹504 | 1 day |
| Sardine | 10 | ₹150 | ₹157 | 1 day |

Fish ₹18,380 + trip costs ₹900 (transport ₹500, harbor ice ₹250, loading ₹150) = **₹19,280 paid at the harbor**.

**Shop expenses for the day**

Rent ₹500 · Wages ₹700 · Covers ₹120 · Ice ₹200 · Power ₹120 · Other ₹80 = **₹1,720**

### Sells at the usual prices out of habit

Everything sells because the owner's prices are lower than the neighbours'.

| Fish sold | kg | Price/kg | Fish cost/kg | Sell screen | Cleaning |
|---|---:|---:|---:|---|---:|
| Sardine | 10 | ₹170 | ₹157 | 🟠 Low margin | ₹30 |
| Seer | 6 | ₹1,050 | ₹1,049 | 🟠 Low margin | ₹430 |
| Mackerel | 15 | ₹240 | ₹231 | 🟠 Low margin | ₹140 |
| Trevally | 10 | ₹480 | ₹493 | 🔴 Below cost | ₹280 |
| Prawn | 6 | ₹500 | ₹504 | 🔴 Below cost | ₹120 |

| Day close | |
|---|---:|
| Fish sales | ₹19,400 |
| Cleaning charges | ₹1,000 |
| Fish cost of what sold | −₹19,280 |
| Shop expenses | −₹1,720 |
| **Net loss** | **−₹600** (-2.94%) |
| Cash / UPI received | ₹11,805 / ₹8,595 |
| Cash that should be in the drawer | ₹10,085 |
| Fish left for tomorrow (at cost) | none |

### Re-prices when the Sell screen turns red

A few kg of each fish are left for tomorrow; seer and trevally are still fresh.

| Fish sold | kg | Price/kg | Fish cost/kg | Sell screen | Cleaning |
|---|---:|---:|---:|---|---:|
| Sardine | 9.5 | ₹190 | ₹157 | 🟠 Low margin | ₹30 |
| Seer | 5.5 | ₹1,250 | ₹1,049 | 🟠 Low margin | ₹400 |
| Mackerel | 14 | ₹280 | ₹231 | 🟠 Low margin | ₹120 |
| Trevally | 9 | ₹580 | ₹493 | 🟠 Low margin | ₹270 |
| Prawn | 5.5 | ₹620 | ₹504 | 🟠 Low margin | ₹110 |

| Day close | |
|---|---:|
| Fish sales | ₹21,230 |
| Cleaning charges | ₹930 |
| Fish cost of what sold | −₹17,701 |
| Shop expenses | −₹1,720 |
| **Net profit** | **₹2,739** (12.36%) |
| Cash / UPI received | ₹12,410 / ₹9,750 |
| Cash that should be in the drawer | ₹10,690 |
| Fish left for tomorrow (at cost) | ₹1,579: 1 kg Mackerel, 0.5 kg Prawn, 0.5 kg Sardine, 0.5 kg Seer, 1 kg Trevally |

**Difference:** ₹3,339 more when the owner chooses "Re-prices when the Sell screen turns red".

**What the owner learns:** Selling out is not the same as making money. At the old prices prawn and trevally sell below landed cost and the day is a loss. The Sell screen shows the colour (red below cost, amber low margin) without customers seeing the numbers, so the owner can raise prices with confidence.

**Where Profitsh helps:** Sell: Good / Low margin / Below cost colour per price, numbers hidden from customers; Sell: break-even and target-margin price chips (tap to fill); Buy: landed cost includes the trip costs.

**Not in the app yet:** No harbor price history to show how far today's rate is above normal.

## 5. Last-day stock: sell at break-even or throw it away

**Saturday, 19 Dec · about 100 customers**

Seven kg of trevally bought on Thursday must go today. A normal Saturday otherwise. By 5 pm, 4 kg of the old trevally and 3 kg of sardine are still on the counter. Two ways the evening can go.

Opening stock: 7 kg Trevally (Trevally left from Thursday, landed cost about ₹396/kg).

**At the harbor (05:30)**

| Fish | kg | Harbor rate | Landed cost/kg | Shelf life |
|---|---:|---:|---:|---:|
| Seer | 7 | ₹800 | ₹842 | 2 days |
| Pomfret | 6 | ₹600 | ₹631 | 2 days |
| Mackerel | 20 | ₹180 | ₹189 | 1 day |
| Prawn | 8 | ₹380 | ₹400 | 1 day |
| Sardine | 12 | ₹120 | ₹126 | 1 day |

Fish ₹17,280 + trip costs ₹900 (transport ₹500, harbor ice ₹250, loading ₹150) = **₹18,180 paid at the harbor**.

**Shop expenses for the day**

Rent ₹500 · Wages ₹700 · Covers ₹150 · Ice ₹200 · Power ₹120 · Other ₹80 = **₹1,750**

### Holds the price, throws the rest at night

| Fish sold | kg | Price/kg | Fish cost/kg | Sell screen | Cleaning |
|---|---:|---:|---:|---|---:|
| Sardine | 9 | ₹170 | ₹126 | 🟢 Good | ₹30 |
| Seer | 7 | ₹1,050 | ₹842 | 🟠 Low margin | ₹540 |
| Mackerel | 20 | ₹240 | ₹189 | 🟢 Good | ₹250 |
| Pomfret | 6 | ₹800 | ₹631 | 🟢 Good | ₹300 |
| Prawn | 8 | ₹500 | ₹400 | 🟢 Good | ₹200 |
| Trevally | 3 | ₹480 | ₹396 | 🟠 Low margin | ₹90 |

Written off: 4 kg Trevally (expired, past its sell-by day); 3 kg Sardine (unsold, soft by night).

| Day close | |
|---|---:|
| Fish sales | ₹23,920 |
| Cleaning charges | ₹1,410 |
| Fish cost of what sold | −₹18,989 |
| Wastage loss | −₹1,963 |
| Shop expenses | −₹1,750 |
| **Net profit** | **₹2,628** (10.37%) |
| Cash / UPI received | ₹14,240 / ₹11,090 |
| Cash that should be in the drawer | ₹12,490 |
| Fish left for tomorrow (at cost) | none |

### Clears it from 5 pm near break-even

Prices chosen with the break-even chip on Sell.

| Fish sold | kg | Price/kg | Fish cost/kg | Sell screen | Cleaning |
|---|---:|---:|---:|---|---:|
| Sardine | 9 | ₹170 | ₹126 | 🟢 Good | ₹30 |
| Seer | 7 | ₹1,050 | ₹842 | 🟠 Low margin | ₹540 |
| Mackerel | 20 | ₹240 | ₹189 | 🟢 Good | ₹250 |
| Pomfret | 6 | ₹800 | ₹631 | 🟢 Good | ₹300 |
| Prawn | 8 | ₹500 | ₹400 | 🟢 Good | ₹200 |
| Trevally | 3 | ₹480 | ₹396 | 🟠 Low margin | ₹90 |
| Trevally (evening) | 4 | ₹400 | ₹396 | 🟠 Low margin | ₹0 |
| Sardine (evening) | 3 | ₹130 | ₹126 | 🟠 Low margin | ₹0 |

| Day close | |
|---|---:|
| Fish sales | ₹25,910 |
| Cleaning charges | ₹1,410 |
| Fish cost of what sold | −₹20,952 |
| Shop expenses | −₹1,750 |
| **Net profit** | **₹4,618** (16.9%) |
| Cash / UPI received | ₹16,230 / ₹11,090 |
| Cash that should be in the drawer | ₹14,480 |
| Fish left for tomorrow (at cost) | none |

**Difference:** ₹1,990 more when the owner chooses "Clears it from 5 pm near break-even".

**What the owner learns:** Fish that cannot be sold tomorrow is worth only what it fetches today. Selling it near break-even recovers the money that throwing it away loses. Stock shows what must go today, and the break-even chip shows how low the price can go.

**Where Profitsh helps:** Stock: "Sell today" badge and sell-first card; Sell: break-even chip (landed cost) to set a clearance price; Sell: oldest stock is costed first (first in, first out).

**Not in the app yet:** Clearance sales are ordinary sales; no discount marker or "lost to clearance" figure.

## 6. Sunday rush: biggest day, extra helpers and covers

**Sunday, 20 Dec · about 232 customers**

The busiest day of the week. The owner buys 133 kg across eight fish in a bigger vehicle, hires two extra helpers to clean and cut, and nearly every customer pays for cleaning. About 230 customers; about half the money comes by UPI.

**At the harbor (04:45)**

| Fish | kg | Harbor rate | Landed cost/kg | Shelf life |
|---|---:|---:|---:|---:|
| Seer | 15 | ₹800 | ₹827 | 2 days |
| Pomfret | 10 | ₹600 | ₹620 | 2 days |
| Trevally | 20 | ₹380 | ₹393 | 2 days |
| Red snapper | 15 | ₹300 | ₹310 | 2 days |
| Mackerel | 30 | ₹180 | ₹186 | 1 day |
| Prawn | 15 | ₹380 | ₹393 | 1 day |
| Sardine | 20 | ₹120 | ₹124 | 1 day |
| Squid | 8 | ₹320 | ₹331 | 2 days |

Fish ₹46,160 + trip costs ₹1,550 (transport ₹800, harbor ice ₹450, loading ₹300) = **₹47,710 paid at the harbor**.

**Shop expenses for the day**

Rent ₹500 · Wages ₹700 · Covers ₹350 · Ice ₹350 · Power ₹120 · Other ₹150 · Wages ₹1,000 = **₹3,170**

| Fish sold | kg | Price/kg | Fish cost/kg | Sell screen | Cleaning |
|---|---:|---:|---:|---|---:|
| Sardine | 20 | ₹180 | ₹124 | 🟢 Good | ₹130 |
| Mackerel | 30 | ₹250 | ₹186 | 🟢 Good | ₹540 |
| Seer | 14.5 | ₹1,100 | ₹827 | 🟢 Good | ₹1,260 |
| Pomfret | 10 | ₹850 | ₹620 | 🟢 Good | ₹600 |
| Trevally | 19 | ₹500 | ₹393 | 🟢 Good | ₹660 |
| Red snapper | 14 | ₹420 | ₹310 | 🟢 Good | ₹480 |
| Prawn | 15 | ₹520 | ₹393 | 🟢 Good | ₹450 |
| Squid | 7.5 | ₹440 | ₹331 | 🟢 Good | ₹260 |

| Day close | |
|---|---:|
| Fish sales | ₹62,030 |
| Cleaning charges | ₹4,380 |
| Fish cost of what sold | −₹46,428 |
| Shop expenses | −₹3,170 |
| **Net profit** | **₹16,812** (25.32%) |
| Cash / UPI received | ₹33,000 / ₹33,410 |
| Cash that should be in the drawer | ₹29,830 |
| Fish left for tomorrow (at cost) | ₹1,282: 0.5 kg Seer, 1 kg Trevally, 1 kg Red snapper, 0.5 kg Squid |

**What the owner learns:** Cleaning charges add thousands of rupees on a Sunday and are real income; extra wages and covers are real costs. With half the money coming by UPI, the cash-in-drawer figure tells the owner exactly how much cash to expect at closing.

**Where Profitsh helps:** Sell: cleaning charge chips per sale, counted as income; Accounts > Day: cash vs UPI totals and cash that should be in the drawer; Accounts > Expenses: extra wages and covers as separate lines.

**Not in the app yet:** Cash in drawer does not include the morning's opening cash or the cash paid at the harbor.

## What v1.1 already records (checked in the code)

| Everyday item | In the app? | Where |
|---|---|---|
| Harbor purchase, several fish, per kg or lot total | Yes | Buy |
| Transport, harbor ice, loading | Yes, as one trip-cost total spread into landed cost | Buy → Trip costs |
| Shelf life, days left, what to sell first | Yes | Stock |
| Sale by weight or "₹500 worth", price per sale | Yes | Sell |
| Cleaning / cutting charge | Yes, counted as income | Sell |
| Cash or UPI per sale | Yes | Sell |
| Below cost / low margin warning without showing numbers | Yes (Show cost toggle) | Sell |
| Break-even and target-margin price | Yes, fish landed cost only | Sell (Show cost on) |
| Spoiled, expired, unsold, given-free fish | Yes, with reason | Stock → Write off |
| Rent, wages, covers, shop ice, power, other | Yes, typed as dated expenses | Accounts → Expenses |
| Net profit after expenses and wastage, per day and week | Yes | Accounts → Day / Week |
| Cash that should be in the drawer | Yes: cash sales − expenses | Accounts → Day |
| Leftover stock carried to the next day | Yes, first in, first out | Stock / Sell |

## Gaps these scenarios expose

1. **No fixed daily costs.** Rent, wages and power have to be typed every day. Typing the ₹15,000 monthly rent once makes that day or week look like a big loss, and there is no Month view to average it out.
2. **Break-even ignores shop costs.** The Sell screen's break-even is the fish's landed cost. Nothing tells the owner "you need about ₹X of sales today to cover rent, wages, ice and power" (the slow-day loss).
3. **Cash in drawer is partial.** It is cash sales minus shop expenses. It leaves out the opening cash in the drawer and the cash paid at the harbor for fish and trip costs.
4. **Trip costs are one number.** Transport, harbor ice and loading are entered as a single total, so the owner cannot later see which one went up.
5. **No discount or clearance marker.** An evening price cut is an ordinary sale; the app cannot say how much was given up to clear stock.
6. **Wastage reasons are not totalled.** Reasons are saved per write-off, but no screen adds up "spoiled this week" vs "given free".
7. **No harbor price history.** The owner cannot see that today's seer rate is 25% above last week's.

## Notes for the deck and demo data

- Colours here use a 20% target margin. At the app's default 25%, most normal prices (seer at ₹1,050 is about 20%) show 🟠 Low margin, so set the target to 20% in Accounts → Settings before taking screenshots, or say in the deck that each owner sets the target.
- Each `sales` line in `scenarios.json` is the total for `bills` customers. Split it into single sales (cleaning shared between them) for a realistic sales list.
- Loading several scenarios into one book changes later days, because leftover stock is sold first. Load one scenario per book, or accept small differences.
- Price source for scale: [DT Next, Kasimedu prices, 26 Oct 2026](https://www.dtnext.in/news/chennai/kasimedu-fish-prices-rise-amid-low-supply-seer-fish-sells-at-rs-950-per-kg).
