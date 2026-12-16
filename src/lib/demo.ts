import { addPurchase, addSale, addWaste, DAY, daysLeft, remaining, round2, startOfDay } from './logic';
import { addExpense } from './money';
import { emptyState, ExpenseCategory, PayMode, Settings, State } from './types';

/**
 * Sample shop for demos, screenshots and showing owners how the accounts read.
 *
 * Made-up numbers, built with the same functions the app uses (so stock, FIFO costs, wastage
 * and reports all agree). Dates run up to `now`, so the sample always looks current.
 * Same `seed` and `now` give the same numbers.
 *
 * Never written to the phone: the store keeps it in memory only (see StoreProvider.startDemo).
 */

type Fish = {
  variety: string;
  harbor: number; // usual Kasimedu rate, ₹/kg
  price: number; // usual counter price, ₹/kg
  sundayPrice: number;
  kgPerDay: number; // usual sales on a normal weekday
  shelf: number; // days
  buyChance: number; // chance it's bought on a weekday (Sunday buys everything)
};

/**
 * The shop from the owner-pitch scenarios (docs/pitch/scenarios on branch claude/pitch-scenarios):
 * one counter in a Chennai market, owner + 1 helper, buys at Kasimedu. Same fish, harbor rates,
 * counter prices and daily costs. Illustrative December prices, not market data.
 */
export const DEMO_FISH: Fish[] = [
  { variety: 'Seer', harbor: 800, price: 1050, sundayPrice: 1100, kgPerDay: 7.5, shelf: 2, buyChance: 1 },
  { variety: 'Trevally', harbor: 380, price: 480, sundayPrice: 500, kgPerDay: 13, shelf: 2, buyChance: 1 },
  { variety: 'Mackerel', harbor: 180, price: 240, sundayPrice: 250, kgPerDay: 19, shelf: 1, buyChance: 1 },
  { variety: 'Prawn', harbor: 380, price: 500, sundayPrice: 520, kgPerDay: 8, shelf: 1, buyChance: 1 },
  { variety: 'Sardine', harbor: 120, price: 170, sundayPrice: 180, kgPerDay: 14, shelf: 1, buyChance: 1 },
  { variety: 'Squid', harbor: 320, price: 420, sundayPrice: 440, kgPerDay: 4, shelf: 2, buyChance: 0.35 },
  { variety: 'Pomfret', harbor: 600, price: 800, sundayPrice: 850, kgPerDay: 4, shelf: 2, buyChance: 0.3 },
  { variety: 'Red snapper', harbor: 300, price: 400, sundayPrice: 420, kgPerDay: 5, shelf: 2, buyChance: 0.2 },
];

/** Sunday is the big fish day; Tuesday is quiet. Index = Date.getDay(). */
const DAY_FACTOR = [2.0, 0.9, 0.75, 1.0, 0.95, 0.95, 1.1];

/** Shop running costs per day, as in the pitch scenarios (rent ₹15,000 and power ₹3,600 a month, entered daily). */
export const DEMO_COSTS = { rent: 500, wages: 700, sundayHelpers: 1000, ice: 200, sundayIce: 350, power: 120, other: 80, sundayOther: 150, coverEach: 1.5 };

/** Harbor trip costs (transport, harbor ice, loading): ₹900 usually, ₹1,550 for the big Sunday buy. */
const TRIP = { usual: 900, sunday: 1550 };

/** Target margin used by the scenarios; at the app default of 25% most usual prices show amber. */
export const DEMO_TARGET_MARGIN = 20;

/** Small seeded random generator (mulberry32), so a given seed always gives the same shop. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const H = 3600 * 1000;
const MIN = 60 * 1000;
const roundTo = (n: number, step: number) => Math.round(n / step) * step;

/** Typical counter weights, kg (the scenarios average a little over half a kilo a customer). */
const WEIGHTS = [0.25, 0.25, 0.5, 0.5, 0.5, 0.5, 0.75, 1, 1, 1.5];

export type DemoOptions = { days?: number; seed?: number; settings?: Partial<Settings> };

/** A sample shop's books: `days` days of trading ending at `now` (today stops at `now`). */
export function demoState(now: number, opts: DemoOptions = {}): State {
  const days = opts.days ?? 21;
  const r = rng(opts.seed ?? 20261216);
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const between = (a: number, b: number) => a + r() * (b - a);

  let s: State = {
    ...emptyState(),
    settings: {
      ...emptyState().settings,
      ...opts.settings,
      targetMarginPct: DEMO_TARGET_MARGIN,
      // A recent backup, so the sample doesn't nag about one.
      lastBackupAt: now - 2 * DAY,
    },
  };
  const expense = (category: ExpenseCategory, amount: number, date: number, note?: string) => {
    if (date <= now) s = addExpense(s, { category, amount, date, note }).state;
  };
  // Stock only lives 1–2 days, so work on recent records: keeps the sample quick to build on a phone.
  const recent = (from: number): State => ({
    ...s,
    batches: s.batches.filter((b) => b.purchasedAt >= from),
    sales: s.sales.filter((x) => x.date >= from),
    wastes: s.wastes.filter((x) => x.date >= from),
  });

  const today = startOfDay(now);
  for (let d = days - 1; d >= 0; d--) {
    const day = startOfDay(today - d * DAY + 2 * H);
    const isToday = day === today;
    const dow = new Date(day).getDay();
    const sunday = dow === 0;
    const factor = DAY_FACTOR[dow] * between(0.9, 1.1);
    // One rainy weekday, a week back: bought as usual before the rain, few customers came.
    const rain = d === 6 && !sunday ? 0.35 : 1;
    const window = day - 4 * DAY;

    // 1. Harbor trip at dawn: buy roughly what the day should sell, less what's still in stock.
    const tripAt = day + 5 * H + Math.floor(between(15, 50)) * MIN;
    if (tripAt > now) break;
    const w = recent(window);
    const lines: { variety: string; qty: number; rawCostPerKg: number; shelfLifeDays: number }[] = [];
    for (const f of DEMO_FISH) {
      if (!sunday && r() > f.buyChance) continue;
      const inStock = w.batches.filter((b) => b.variety === f.variety).reduce((a, b) => a + remaining(b, w), 0);
      const want = f.kgPerDay * factor * between(1.0, 1.2) - inStock;
      if (want < 2) continue;
      lines.push({
        variety: f.variety,
        qty: roundTo(want, 0.5),
        // Harbor rates move a little day to day; the counter price mostly doesn't.
        rawCostPerKg: roundTo(f.harbor * between(0.93, 1.08), 10),
        shelfLifeDays: f.shelf,
      });
    }
    s = addPurchase(s, { date: tripAt, harbor: 'Kasimedu', extraCost: sunday ? TRIP.sunday : TRIP.usual, lines });

    // 2. Counter sales: morning rush and evening, one sale per customer.
    const slots = [
      { from: day + 6 * H + 30 * MIN, to: day + 12 * H + 30 * MIN, share: 0.65 },
      { from: day + 16 * H, to: day + 20 * H + 30 * MIN, share: 0.35 },
    ];
    let bills = 0;
    for (const f of DEMO_FISH) {
      const price = sunday ? f.sundayPrice : f.price;
      const demand = f.kgPerDay * factor * rain * between(0.85, 1.05);
      for (const slot of slots) {
        let left = demand * slot.share;
        let t = slot.from + Math.floor(between(0, 15)) * MIN;
        // Spread this fish's customers across the slot.
        const gap = Math.max(3, Math.floor((slot.to - slot.from) / MIN / Math.max(1, left / 0.6)));
        while (left > 0.2 && t < slot.to && t < now) {
          const qty = Math.min(pick(WEIGHTS), Math.max(0.25, roundTo(left, 0.25)));
          const payment: PayMode = r() < (sunday ? 0.5 : 0.44) ? 'upi' : 'cash';
          const cleaning = r() < (sunday ? 0.6 : 0.5) ? Math.max(20, roundTo(qty * 40, 10)) : 0;
          // Evening: the one-day fish go ₹20–40 cheaper to clear them.
          const evening = slot.from > day + 15 * H && f.shelf === 1 && r() < 0.5;
          const pricePerKg = evening ? price - roundTo(between(20, 40), 10) : price;
          const w2 = recent(window);
          const res = addSale(w2, { variety: f.variety, qty, pricePerKg, date: t, payment, cleaning });
          if (res.error || !res.sale) break; // sold out
          s = { ...s, sales: [...s.sales, res.sale] };
          bills++;
          left -= qty;
          t += Math.floor(between(gap * 0.5, gap * 1.5)) * MIN;
        }
      }
    }

    // 3. Shop running costs, typed in every day (the app has no fixed daily costs yet):
    // the known ones when the shop opens, covers at the close once the day's count is known.
    const openAt = day + 6 * H + 20 * MIN;
    const closeAt = day + 20 * H + 45 * MIN;
    expense('rent', DEMO_COSTS.rent, openAt, 'Daily share of ₹15,000 rent');
    expense('wages', DEMO_COSTS.wages, openAt, 'Helper / cutter');
    if (sunday) expense('wages', DEMO_COSTS.sundayHelpers, openAt, '2 extra helpers for Sunday');
    expense('ice', sunday ? DEMO_COSTS.sundayIce : DEMO_COSTS.ice, openAt, 'Display ice');
    expense('power', DEMO_COSTS.power, openAt, 'Daily share of ₹3,600 power bill');
    expense('other', sunday ? DEMO_COSTS.sundayOther : DEMO_COSTS.other, openAt, 'Water, leaves, cleaning');
    expense('covers', Math.max(30, roundTo(bills * DEMO_COSTS.coverEach, 10)), closeAt, `About ${bills} carry covers`);

    // 4. End of day: throw what can't be sold tomorrow; now and then a soft piece or one given free.
    const close = day + 21 * H;
    if (isToday || close > now) continue;
    const w3 = recent(window);
    for (const b of w3.batches) {
      const left = remaining(b, w3);
      if (left <= 0) continue;
      if (daysLeft(b, close) <= 0) s = addWaste(s, { batchId: b.id, qty: round2(left), reason: 'unsold', date: close });
      else if (r() < 0.12) s = addWaste(s, { batchId: b.id, qty: Math.min(left, roundTo(between(0.25, 1), 0.25)), reason: pick(['spoiled', 'spoiled', 'free']), date: close });
    }
  }
  for (const k of ['sales', 'wastes', 'expenses'] as const) (s[k] as { date: number }[]).sort((a, b) => a.date - b.date);
  return s;
}
