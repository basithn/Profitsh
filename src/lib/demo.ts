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
  harbor: number; // typical harbor price, ₹/kg
  markup: number; // counter price = landed cost × markup
  kgPerDay: number; // typical demand on a normal weekday
  shelf: number; // days
  buyChance: number; // chance it's bought on a given trip
};

/** Illustrative December prices for a Tamil Nadu coast shop. Not market data. */
export const DEMO_FISH: Fish[] = [
  { variety: 'Seer', harbor: 640, markup: 1.32, kgPerDay: 6, shelf: 2, buyChance: 1 },
  { variety: 'Pomfret', harbor: 620, markup: 1.3, kgPerDay: 4, shelf: 2, buyChance: 0.85 },
  { variety: 'Red snapper', harbor: 360, markup: 1.35, kgPerDay: 5, shelf: 2, buyChance: 0.9 },
  { variety: 'Trevally', harbor: 250, markup: 1.38, kgPerDay: 5, shelf: 2, buyChance: 0.8 },
  { variety: 'Mackerel', harbor: 170, markup: 1.45, kgPerDay: 9, shelf: 1, buyChance: 1 },
  { variety: 'Sardine', harbor: 95, markup: 1.55, kgPerDay: 10, shelf: 1, buyChance: 1 },
  { variety: 'Anchovy', harbor: 170, markup: 1.45, kgPerDay: 4, shelf: 1, buyChance: 0.7 },
  { variety: 'Prawn', harbor: 380, markup: 1.35, kgPerDay: 4, shelf: 1, buyChance: 0.9 },
  { variety: 'Squid', harbor: 260, markup: 1.38, kgPerDay: 3, shelf: 2, buyChance: 0.6 },
  { variety: 'Crab', harbor: 280, markup: 1.4, kgPerDay: 2.5, shelf: 1, buyChance: 0.5 },
];

const HARBORS = ['Kasimedu', 'Kasimedu', 'Kasimedu', 'Royapuram'];

/** Sunday is the big fish day; Tuesday is quiet (many families skip non-veg). Index = Date.getDay(). */
const DAY_FACTOR = [1.7, 0.95, 0.65, 1.0, 0.9, 1.05, 1.25];

/** Shop running costs. Rent and power are paid monthly, the rest daily. */
export const DEMO_COSTS = { wages: 1200, ice: 150, covers: 70, rent: 18000, power: 2600 };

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

/** Typical counter weights, kg. */
const WEIGHTS = [0.25, 0.5, 0.5, 0.75, 1, 1, 1, 1.5, 1.5, 2, 2.5, 3];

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
      // A recent backup, so the sample doesn't nag about one.
      lastBackupAt: now - 2 * DAY,
    },
  };
  const expense = (category: ExpenseCategory, amount: number, date: number, note?: string) => {
    if (date <= now) s = addExpense(s, { category, amount, date, note }).state;
  };

  const today = startOfDay(now);
  for (let d = days - 1; d >= 0; d--) {
    const day = startOfDay(today - d * DAY + 2 * H);
    const isToday = day === today;
    const dow = new Date(day).getDay();
    const factor = DAY_FACTOR[dow] * between(0.9, 1.1);

    // 1. Harbor trip at dawn: buy roughly what the day should sell, less what's still in stock.
    const tripAt = day + 5 * H + Math.floor(between(0, 50)) * MIN;
    if (tripAt > now) break;
    const lines: { variety: string; qty: number; rawCostPerKg: number; shelfLifeDays: number }[] = [];
    for (const f of DEMO_FISH) {
      if (r() > f.buyChance && dow !== 0) continue;
      const inStock = s.batches
        .filter((b) => b.variety === f.variety)
        .reduce((a, b) => a + remaining(b, s), 0);
      const want = f.kgPerDay * factor * between(1.0, 1.25) - inStock;
      if (want < 1.5) continue;
      lines.push({
        variety: f.variety,
        qty: roundTo(want, 0.5),
        rawCostPerKg: roundTo(f.harbor * between(0.9, 1.1), 5),
        shelfLifeDays: f.shelf,
      });
    }
    const boughtKg = lines.reduce((a, l) => a + l.qty, 0);
    // Transport, ice and loading at the harbor; goes into landed cost, not shop expenses.
    const tripCost = roundTo(450 + boughtKg * 4 + between(0, 150), 10);
    s = addPurchase(s, { date: tripAt, harbor: pick(HARBORS), extraCost: tripCost, lines });

    // 2. Shop running costs.
    expense('ice', DEMO_COSTS.ice, day + 6 * H + 30 * MIN);
    expense('covers', DEMO_COSTS.covers, day + 6 * H + 35 * MIN, 'Carry bags');
    expense('wages', DEMO_COSTS.wages, day + 20 * H + 30 * MIN, '2 helpers');
    if (new Date(day).getDate() === 1) expense('rent', DEMO_COSTS.rent, day + 10 * H, 'Shop rent');
    if (new Date(day).getDate() === 5) expense('power', DEMO_COSTS.power, day + 11 * H, 'EB bill');
    if (r() < 0.15) expense('other', roundTo(between(100, 300), 10), day + 15 * H, pick(['Knife sharpening', 'Scale repair', 'Cleaning']));

    // 3. Counter sales, morning rush and evening, with today's price for each fish.
    const price = new Map<string, number>();
    for (const b of s.batches.filter((x) => x.tripId === s.trips[s.trips.length - 1].id)) {
      const f = DEMO_FISH.find((x) => x.variety === b.variety)!;
      price.set(b.variety, roundTo(b.costPerKg * f.markup, 10));
    }
    const slots = [
      { from: day + 6 * H + 30 * MIN, to: day + 12 * H + 30 * MIN, share: 0.65 },
      { from: day + 16 * H, to: day + 20 * H + 30 * MIN, share: 0.35 },
    ];
    for (const f of DEMO_FISH) {
      const stocked = s.batches.filter((b) => b.variety === f.variety && remaining(b, s) > 0);
      if (!stocked.length) continue;
      // Older stock still in the cold room is sold at its own day's price, a little cheaper.
      const p = price.get(f.variety) ?? roundTo(stocked[0].costPerKg * (f.markup - 0.08), 10);
      const demand = f.kgPerDay * factor * between(0.8, 1.0);
      for (const slot of slots) {
        let left = demand * slot.share;
        let t = slot.from + Math.floor(between(0, 20)) * MIN;
        while (left > 0.2 && t < slot.to && t < now) {
          const qty = Math.min(pick(WEIGHTS), roundTo(left, 0.25) || 0.25);
          const payment: PayMode = r() < 0.58 ? 'upi' : 'cash';
          const cleaning = r() < 0.45 ? Math.max(20, roundTo(qty * 30, 10)) : 0;
          // Now and then a regular gets ₹10–20 off.
          const pricePerKg = r() < 0.12 ? p - roundTo(between(10, 20), 10) : p;
          const res = addSale(s, { variety: f.variety, qty, pricePerKg, date: t, payment, cleaning });
          if (res.error) break; // sold out
          s = res.state;
          left -= qty;
          t += Math.floor(between(4, 25)) * MIN;
        }
      }
    }

    // 4. End of day: throw what can't be sold tomorrow; the odd spoiled piece.
    const close = day + 21 * H;
    if (isToday || close > now) continue;
    for (const b of s.batches) {
      const left = remaining(b, s);
      if (left <= 0) continue;
      if (daysLeft(b, close) <= 0) s = addWaste(s, { batchId: b.id, qty: round2(left), reason: 'expired', date: close });
      else if (r() < 0.1) s = addWaste(s, { batchId: b.id, qty: Math.min(left, roundTo(between(0.25, 1), 0.25)), reason: 'spoiled', date: close });
    }
  }
  s.sales.sort((a, b) => a.date - b.date);
  s.expenses.sort((a, b) => a.date - b.date);
  s.wastes.sort((a, b) => a.date - b.date);
  return s;
}
