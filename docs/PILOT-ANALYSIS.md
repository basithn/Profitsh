# Pilot readiness: analysis, brainstorm and v1.1 scope

_16 Dec 2026. Goal: hand Profitsh to fish shop owners who buy at the harbor and sell at their shop counter._

## 1. What was already built (v1.0, checked in the code, not just the docs)

| Area | What the code does | Gap for a real shop |
|---|---|---|
| Buy | Harbor trip with several fish lines (kg, price/kg, shelf life). Trip costs (transport, ice, loading) spread over the lines by value → landed cost/kg. | Harbor lots are often priced as one total, not per kg. Typed fish names only. |
| Stock | Batches per fish, freshness badges, "sell first" card, write-off only for expired / sell-today batches. | Can't write off a bad batch early or record fish given free. |
| Sell | Pick fish, type kg and price; FIFO cost; margin, break-even and target-price chips; undo today's sales. | Shows **cost and margin in plain numbers** to anyone looking at the phone. No cash/UPI/credit, no cleaning charge, no weight shortcuts, no "₹500 worth". |
| Profit | Week (Mon–Sun) P&L, per-fish margin, stock movement ledger, share as text. | Owners close the day, not the week. No shop expenses, no cash-drawer figure. |
| Storage | Whole book stored as **one AsyncStorage value**; write errors are swallowed. | See risk below. No backup: a lost or broken phone loses the books. |
| Language | English only. | Target owners read little English. |
| Tests / CI | 3 logic tests. CI (lint, typecheck, tests) and APK build were green on 1 Dec (`f3210d8`). | — |

**Data-loss risk found.** `@react-native-async-storage/async-storage` 2.2.0 on Android caps its database at 6 MB (`android/config.gradle`, `getDatabaseSize()`), and Android can't read a single row much over 2 MB. v1.0 rewrote the entire book into one value on every save and ignored errors (`.catch(() => {})` in `store.tsx`). A busy shop (~100 sales a day at ~250 bytes each) would reach 2 MB in roughly 3 months; after that, saves fail silently and the app reopens on old data. This had to be fixed before any owner relies on it.

## 2. Brainstorm: a fish shop owner's day

**At the harbor (4–6 am):** buys from auction or agent by lot or by kg, several species, pays cash or runs a tab with the agent. Extra costs: vehicle, ice, loading. Needs: record it fast on the way back; know the real cost per kg.

**At the counter (7 am – 1 pm, busiest on weekends):** weighs fish, haggles, cleans and cuts (charges ₹20–₹100), packs, takes cash or UPI, gives credit to regulars (hotels, messes, neighbours). Wet hands, crowd, customers watching. Needs: record a sale in a few taps; know how low he can go without the customer seeing; never forget who owes what.

**Evening / closing:** counts cash, checks UPI, writes off spoiled fish, pays ice and helper wages, decides what to buy tomorrow. Needs: today's profit, what cash should be in the drawer, what must be sold first tomorrow.

**Constraints:** cheap Android phones, poor signal (offline always), local language, big targets, data must survive a lost phone.

Full idea list (grouped A–I: quick sale, haggling, counter flow, money, stock, record-later, buying, growth, trust) is in the earlier brainstorm on branch `claude/fish-shop-features-brainstorm-kp2xuv` (`docs/02_Product/Roadmap/product-roadmap.md`). This pass agrees with its design rules and its seed fish list.

## 3. Pilot MVP (v1.1): what and why

Rule for picking: an owner must be able to use it **every day for two weeks without help and without losing data**, and it must answer the three questions owners ask: *what did I make today, who owes me, what must I sell first.*

| # | Feature | Why it's in the pilot |
|---|---|---|
| 1 | **Safe storage**: books split into small monthly files (no 2 MB / 6 MB limits), atomic writes, red banner if a save fails, v1.0 data migrated automatically | Without it the app eventually loses data silently |
| 2 | **Backup and restore** to a file shared via WhatsApp / Drive; reminder on Stock after 7 days without one | Phone lost = books lost |
| 3 | **Faster sale**: opens on Sell; weight chips ¼–5 kg; sell by amount (₹500 worth); price pre-filled from last sale | Counter rush |
| 4 | **Hidden cost by default**: price shows as Good / Low margin / Below cost colour; numbers behind a "Show cost" toggle | Customers stand next to the phone |
| 5 | **Cleaning / cutting charge** per sale, counted as income | Real income line in every shop |
| 6 | **Cash / UPI / Credit** per sale | Owners reconcile cash and UPI separately |
| 7 | **Credit book**: customers, balances, part payments (cash/UPI), history, WhatsApp reminder text | Udhaar is a top pain; paper notebooks get lost |
| 8 | **Daily close**: Day / Week view with net profit after shop expenses, money in by mode, credit given/collected, *cash that should be in the drawer* | Owners close the day, not the week |
| 9 | **Shop expenses** (ice, covers, wages, rent, power, other) | Profit is wrong without them |
| 10 | **Write-off any time** with reasons (spoiled, expired, unsold, given free, other) | Fish goes bad before the date too |
| 11 | **Lot-total pricing** in Buy; common fish chips with shelf-life defaults | Harbor lots are priced as a total |
| 12 | **Tamil UI** (switch in Accounts → Settings) with Tamil fish names; bigger touch targets (48–56 dp) | Owners read little English; wet hands |

### Later (not in the pilot)

- Morning rate card; secret price code; bargain meter
- End-of-day reconcile for shops that log nothing during the rush (count what's left + cash collected)
- Automatic Google Drive backup (needs sign-in); multi-phone sync for family
- Push alerts ("4 kg Paarai must go today"); suggested discount near expiry
- Sell by heap (kooru) or piece; weight before/after cleaning; token/order queue for helpers
- Supplier/agent credit book; harbor price history; suggested buy quantity; season/ban calendar
- UPI QR on screen; daily rate card image for WhatsApp status; voice entry; Bluetooth scale
- More languages (Malayalam, Telugu, Kannada): dictionary structure is ready in `src/lib/i18n.ts`

## 4. What only Abdul can decide

1. **First language** for the pilot market. v1.1 ships English + Tamil (draft Tamil, needs a native speaker's check). If the pilot is in Karnataka, Kerala or Andhra, a Kannada, Malayalam or Telugu dictionary is a small, separate change.
2. **App name owners see**: "Fish Shop Ledger" / "மீன் கடை கணக்கு" today; the repo and backup files say "Profitsh".
3. **Hide cost by default**: on in v1.1. Some owners may want numbers always visible.
4. **Pilot shops**: how many, which market, and who installs and supports them.
5. **Merging into the default branch** (`ccr-5e067442-8yzxt9`, kept in sync with `ccr-792448a8-ywcieo` per `AGENTS.md`). v1.1 is on `claude/pilot-ready-v1-1` until then.

## 5. Known limits of v1.1

- Not yet run on a physical phone in this pass: logic is unit-tested (11 tests), the JS bundle builds, and CI builds the APK, but the screens need a hands-on check before handing out (see the checklist in `OWNER-GUIDE.md`).
- The APK is signed with the build's debug key, so it installs by sideloading (not Play Store). Keep using CI-built APKs for updates so they install over the old one and keep data.
- Tamil text and fish names are a first draft.
