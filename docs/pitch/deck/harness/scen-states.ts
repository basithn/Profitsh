/**
 * Builds docs/pitch/scenarios/scenarios.json and README.md for the Profitsh owner pitch.
 * Every number comes from the app's own business logic in src/lib (addPurchase, addSale,
 * addWaste, addExpense, periodReport), so the figures match what the Accounts > Day screen shows.
 *
 * Run:  TZ=Asia/Kolkata npx -y tsx build-scenarios.ts <repo-dir>
 * Each scenario (and each variant) is computed on its own fresh book: nothing carries between days.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as fs from 'fs';
import * as path from 'path';

import * as logic from '../../shots/src/lib/logic';
import * as money from '../../shots/src/lib/money';
import * as types from '../../shots/src/lib/types';
import { toChunks } from '../../shots/src/lib/persist';
const outDir = process.argv[2] ?? '/tmp/scen';

type PayMode = 'cash' | 'upi';
type Cat = 'ice' | 'covers' | 'wages' | 'rent' | 'power' | 'other';
type BuyLine = { variety: string; kg: number; harborRatePerKg: number; shelfLifeDays: number };
type Trip = { harbor: string; transport: number; harborIce: number; loading: number; other?: number; otherNote?: string };
type SaleLine = { variety: string; kg: number; pricePerKg: number; payment: PayMode; bills: number; cleaning: number; time: string; note?: string };
type WasteLine = { variety: string; kg: number; reason: 'spoiled' | 'expired' | 'unsold' | 'free' | 'other'; note: string; fromOpening?: boolean };
type ExpLine = { category: Cat; amount: number; note: string };
type Opening = { daysAgo: number; lines: { variety: string; kg: number; landedCostPerKg: number; shelfLifeDays: number }[]; note: string };
type Variant = { id: string; label: string; sales: SaleLine[]; wastes: WasteLine[]; extraExpenses?: ExpLine[]; note?: string };
type Scenario = {
  id: string; title: string; titleShort: string; date: string; weekday: string; outcome: 'profit' | 'loss' | 'compare';
  story: string; customers: number;
  opening?: Opening; purchase: { time: string; lines: BuyLine[]; trip: Trip };
  expenses: ExpLine[]; variants: Variant[];
  takeaway: string; lesson: string; appHelps: string[]; appGaps: string[];
};

// ---------- Shop profile (assumptions, per day) ----------
const PROFILE = {
  name: 'One-counter fish shop in a Chennai neighbourhood market, owner + 1 helper/cutter',
  monthlyRent: 15000,
  rentPerDay: 500, // 15,000 / 30
  helperWagePerDay: 700,
  extraHelperWagePerDay: 500,
  coverPrice: 1.5, // one carry cover (bag)
  shopIcePerDay: 200,
  monthlyPower: 3600,
  powerPerDay: 120, // 3,600 / 30
  otherPerDay: 80,
  targetMarginPct: 20, // set in Accounts > Settings for these scenarios; app default is 25
  usualTrip: { harbor: 'Kasimedu', transport: 500, harborIce: 250, loading: 150 },
};

const covers = (bills: number) => Math.round((bills * PROFILE.coverPrice) / 10) * 10;
const fixed = (bills: number, o: { ice?: number; other?: number; otherNote?: string } = {}): ExpLine[] => [
  { category: 'rent', amount: PROFILE.rentPerDay, note: 'Daily share of ₹15,000 monthly rent' },
  { category: 'wages', amount: PROFILE.helperWagePerDay, note: 'Helper / cutter, daily wage' },
  { category: 'covers', amount: covers(bills), note: `About ${bills} carry covers at ₹1.50` },
  { category: 'ice', amount: o.ice ?? PROFILE.shopIcePerDay, note: 'Display ice at the shop (harbor ice is in trip costs)' },
  { category: 'power', amount: PROFILE.powerPerDay, note: 'Daily share of ₹3,600 power bill (freezer, lights)' },
  { category: 'other', amount: o.other ?? PROFILE.otherPerDay, note: o.otherNote ?? 'Water, newspaper / banana leaf, cleaning' },
];
const S = (variety: string, kg: number, pricePerKg: number, payment: PayMode, bills: number, cleaning: number, time = '09:30', note?: string): SaleLine =>
  ({ variety, kg, pricePerKg, payment, bills, cleaning, time, ...(note ? { note } : {}) });
const B = (variety: string, kg: number, harborRatePerKg: number, shelfLifeDays: number): BuyLine => ({ variety, kg, harborRatePerKg, shelfLifeDays });
const billsOf = (v: SaleLine[]) => v.reduce((a, x) => a + x.bills, 0);

// ---------- Scenarios ----------
const good: SaleLine[] = [
  S('Seer', 4, 1050, 'cash', 10, 300, '08:30'), S('Seer', 3.5, 1050, 'upi', 8, 250, '09:30'),
  S('Trevally', 8, 480, 'cash', 14, 250, '08:45'), S('Trevally', 6, 480, 'upi', 10, 200, '10:00'),
  S('Mackerel', 12, 240, 'cash', 22, 150, '09:00'), S('Mackerel', 8, 240, 'upi', 14, 100, '10:30'),
  S('Prawn', 4, 500, 'cash', 8, 100, '09:15'), S('Prawn', 4, 500, 'upi', 8, 100, '11:00'),
  S('Sardine', 10, 170, 'cash', 12, 30, '08:00'), S('Sardine', 5, 170, 'upi', 6, 20, '11:30'),
];
const slow: SaleLine[] = [
  S('Seer', 1, 1050, 'cash', 3, 80, '09:30'), S('Seer', 0.5, 1050, 'upi', 1, 30, '11:00'),
  S('Trevally', 2, 480, 'cash', 4, 60, '10:00'), S('Trevally', 1, 480, 'upi', 2, 30, '12:00'),
  S('Mackerel', 4, 240, 'cash', 8, 40, '09:45'), S('Mackerel', 2, 200, 'cash', 4, 0, '18:30', 'Evening price cut to move stock'),
  S('Prawn', 2, 500, 'upi', 4, 40, '11:30'),
  S('Sardine', 3, 170, 'cash', 4, 20, '10:30'), S('Sardine', 2, 150, 'cash', 2, 0, '18:45', 'Evening price cut to move stock'),
];
const spoil: SaleLine[] = [
  S('Seer', 3, 1050, 'cash', 8, 200, '08:30'), S('Seer', 2.5, 1050, 'upi', 6, 180, '10:00'),
  S('Trevally', 6, 480, 'cash', 10, 160, '09:00'), S('Trevally', 4, 480, 'upi', 7, 120, '11:00'),
  S('Mackerel', 9, 240, 'cash', 16, 100, '08:45'), S('Mackerel', 5, 240, 'upi', 9, 60, '10:30'),
  S('Prawn', 3, 500, 'cash', 6, 80, '09:30'), S('Prawn', 2, 500, 'upi', 4, 60, '12:00'),
  S('Sardine', 6, 170, 'cash', 7, 30, '08:15'), S('Sardine', 3, 170, 'upi', 4, 10, '11:45'),
  S('Squid', 2, 420, 'cash', 4, 60, '09:45'), S('Squid', 1, 420, 'upi', 2, 40, '12:30'),
];
const spikeHabit: SaleLine[] = [
  S('Seer', 3.5, 1050, 'cash', 9, 250, '08:30'), S('Seer', 2.5, 1050, 'upi', 6, 180, '10:00'),
  S('Trevally', 6, 480, 'cash', 10, 160, '09:00'), S('Trevally', 4, 480, 'upi', 7, 120, '11:00'),
  S('Mackerel', 9, 240, 'cash', 16, 80, '08:45'), S('Mackerel', 6, 240, 'upi', 10, 60, '10:30'),
  S('Prawn', 3, 500, 'cash', 6, 60, '09:30'), S('Prawn', 3, 500, 'upi', 6, 60, '11:30'),
  S('Sardine', 6, 170, 'cash', 7, 20, '08:15'), S('Sardine', 4, 170, 'upi', 5, 10, '11:45'),
];
const spikeRepriced: SaleLine[] = [
  S('Seer', 3, 1250, 'cash', 8, 220, '08:30'), S('Seer', 2.5, 1250, 'upi', 6, 180, '10:00'),
  S('Trevally', 5, 580, 'cash', 9, 150, '09:00'), S('Trevally', 4, 580, 'upi', 7, 120, '11:00'),
  S('Mackerel', 8, 280, 'cash', 14, 70, '08:45'), S('Mackerel', 6, 280, 'upi', 10, 50, '10:30'),
  S('Prawn', 3, 620, 'cash', 6, 60, '09:30'), S('Prawn', 2.5, 620, 'upi', 5, 50, '11:30'),
  S('Sardine', 6, 190, 'cash', 7, 20, '08:15'), S('Sardine', 3.5, 190, 'upi', 4, 10, '11:45'),
];
const satBase: SaleLine[] = [
  S('Seer', 4, 1050, 'cash', 10, 300, '08:30'), S('Seer', 3, 1050, 'upi', 8, 240, '10:00'),
  S('Pomfret', 3, 800, 'cash', 6, 150, '09:00'), S('Pomfret', 3, 800, 'upi', 6, 150, '10:30'),
  S('Mackerel', 12, 240, 'cash', 22, 150, '08:45'), S('Mackerel', 8, 240, 'upi', 14, 100, '10:15'),
  S('Prawn', 4, 500, 'cash', 8, 100, '09:15'), S('Prawn', 4, 500, 'upi', 8, 100, '11:00'),
  S('Sardine', 6, 170, 'cash', 8, 20, '08:00'), S('Sardine', 3, 170, 'upi', 4, 10, '11:30'),
  S('Trevally', 2, 480, 'cash', 4, 60, '09:30'), S('Trevally', 1, 480, 'upi', 2, 30, '12:00'),
];
const sunday: SaleLine[] = [
  S('Seer', 8, 1100, 'cash', 20, 700, '07:30'), S('Seer', 6.5, 1100, 'upi', 16, 560, '09:00'),
  S('Pomfret', 5, 850, 'cash', 10, 300, '07:45'), S('Pomfret', 5, 850, 'upi', 10, 300, '09:30'),
  S('Trevally', 9, 500, 'cash', 16, 320, '08:00'), S('Trevally', 10, 500, 'upi', 17, 340, '10:00'),
  S('Red snapper', 7, 420, 'cash', 12, 240, '08:15'), S('Red snapper', 7, 420, 'upi', 12, 240, '10:30'),
  S('Mackerel', 14, 250, 'cash', 26, 260, '07:15'), S('Mackerel', 16, 250, 'upi', 28, 280, '09:45'),
  S('Prawn', 7, 520, 'cash', 14, 210, '08:30'), S('Prawn', 8, 520, 'upi', 16, 240, '10:45'),
  S('Sardine', 9, 180, 'cash', 10, 60, '07:00'), S('Sardine', 11, 180, 'upi', 12, 70, '11:00'),
  S('Squid', 3.5, 440, 'cash', 6, 120, '08:45'), S('Squid', 4, 440, 'upi', 7, 140, '11:15'),
];

const SCENARIOS: Scenario[] = [
  {
    id: 'good-weekday', takeaway: 'Sold out, and the Day close shows the real profit after shop costs', title: 'A good weekday: almost everything sold', titleShort: 'Good day', date: '2026-12-16', weekday: 'Wednesday', outcome: 'profit',
    story: 'Normal supply at the harbor, normal prices. The owner buys 66 kg across five fish, sells all the one-day fish (mackerel, prawn, sardine) by noon and carries 1.5 kg of seer and trevally to tomorrow. About 60 of 112 customers pay for cleaning.',
    customers: billsOf(good),
    purchase: { time: '05:30', trip: PROFILE.usualTrip, lines: [B('Seer', 8, 800, 2), B('Trevally', 15, 380, 2), B('Mackerel', 20, 180, 1), B('Prawn', 8, 380, 1), B('Sardine', 15, 120, 1)] },
    expenses: fixed(billsOf(good)),
    variants: [{ id: 'main', label: 'What happened', sales: good, wastes: [] }],
    lesson: 'A full counter by noon feels like a great day, but the real number is what is left after rent, wages, ice, power and covers. The Day close shows that figure, plus how much of it should be in the cash drawer and how much came by UPI.',
    appHelps: ['Buy: trip costs spread into landed cost per kg', 'Sell: weight chips, cleaning charge, Cash / UPI per sale', 'Accounts > Day: net profit after shop expenses, cash in drawer, UPI total', 'Stock: leftover seer and trevally carry to tomorrow with days left'],
    appGaps: ['Daily rent, wages and power must be typed every day (no fixed daily costs)'],
  },
  {
    id: 'slow-rainy-day', takeaway: 'Every fish sold above cost, still a loss after rent and wages', title: 'A slow rainy day: fixed costs eat the margin', titleShort: 'Slow day', date: '2026-12-15', weekday: 'Tuesday', outcome: 'loss',
    story: 'Heavy rain all morning. The owner bought the usual 51 kg before the rain started, but only 32 customers come. Late in the evening the owner cuts mackerel and sardine prices to move them. Rent, the helper\'s wage, ice and power are the same as on a busy day.',
    customers: billsOf(slow),
    purchase: { time: '05:30', trip: PROFILE.usualTrip, lines: [B('Seer', 6, 800, 2), B('Trevally', 12, 380, 2), B('Mackerel', 15, 180, 1), B('Prawn', 6, 380, 1), B('Sardine', 12, 120, 1)] },
    expenses: fixed(billsOf(slow)),
    variants: [{ id: 'main', label: 'What happened', sales: slow, wastes: [] }],
    lesson: 'Every fish sold above its cost, yet the day ended in a loss, because the shop costs about ₹1,650 a day to open whatever the weather. The Day close shows the loss the same evening, and Stock shows ₹10,000+ of fish that must sell tomorrow, so the owner can buy less at the harbor next morning.',
    appHelps: ['Accounts > Day: loss shown after shop expenses, not just fish margin', 'Stock: sell-first list and days left for the carried-over fish', 'Sell: price colour still shows the evening cut is above cost'],
    appGaps: ['No "sales needed today to cover shop costs" figure; break-even on Sell covers fish cost only', 'No fixed daily costs, so a slow day\'s rent and wages are easy to forget to enter'],
  },
  {
    id: 'spoilage-power-cut', takeaway: 'A good morning wiped out by spoiled fish', title: 'Spoilage: a power cut and short ice', titleShort: 'Spoilage day', date: '2026-12-17', weekday: 'Thursday', outcome: 'loss',
    story: 'A good morning, then a four-hour power cut from 2 pm and the ice delivery runs short. By evening the leftover prawns, sardines and the rest of the mackerel have gone soft. One kg of mackerel is given free to a regular. The owner buys two extra ice blocks in a hurry.',
    customers: billsOf(spoil),
    purchase: { time: '05:30', trip: PROFILE.usualTrip, lines: [B('Seer', 6, 800, 2), B('Trevally', 12, 380, 2), B('Mackerel', 18, 180, 1), B('Prawn', 10, 380, 1), B('Sardine', 15, 120, 1), B('Squid', 6, 320, 2)] },
    expenses: fixed(billsOf(spoil), { ice: 200 + 400 }).map((e) => (e.category === 'ice' ? { ...e, note: 'Display ice ₹200 + 2 emergency blocks ₹400 during the power cut' } : e)),
    variants: [{
      id: 'main', label: 'What happened', sales: spoil,
      wastes: [
        { variety: 'Prawn', kg: 5, reason: 'spoiled', note: 'Power cut, freezer off' },
        { variety: 'Sardine', kg: 6, reason: 'spoiled', note: 'Power cut, ice short' },
        { variety: 'Mackerel', kg: 3, reason: 'spoiled', note: 'Power cut, ice short' },
        { variety: 'Mackerel', kg: 1, reason: 'free', note: 'Given to a regular customer' },
        { variety: 'Squid', kg: 2, reason: 'spoiled', note: 'Power cut' },
      ],
    }],
    lesson: 'The morning made money; the afternoon gave it all back. Writing off spoiled fish with a reason shows exactly how much the power cut cost, and the pattern (prawns and sardines go first) tells the owner to buy short-life fish in smaller lots or keep a backup for ice.',
    appHelps: ['Stock: write off any time with a reason (spoiled, expired, unsold, given free)', 'Accounts > Day: wastage loss as its own line, separate from shop expenses', 'Stock: shelf life and "sell today" badges for one-day fish'],
    appGaps: ['No reason-wise wastage summary across the week or month (reasons are saved but not totalled)'],
  },
  {
    id: 'harbor-price-spike', takeaway: 'Selling out at old prices loses money; re-pricing saves the day', title: 'Harbor price spike: selling at the old price loses money', titleShort: 'Price spike', date: '2026-12-18', weekday: 'Friday', outcome: 'compare',
    story: 'A rough-sea warning keeps many boats in. Harbor prices jump: seer ₹800 → ₹1,000, prawn ₹380 → ₹480, trevally ₹380 → ₹470, mackerel ₹180 → ₹220, sardine ₹120 → ₹150. The owner buys less (47 kg). Two ways the day can go.',
    customers: billsOf(spikeHabit),
    purchase: { time: '05:30', trip: PROFILE.usualTrip, lines: [B('Seer', 6, 1000, 2), B('Trevally', 10, 470, 2), B('Mackerel', 15, 220, 1), B('Prawn', 6, 480, 1), B('Sardine', 10, 150, 1)] },
    expenses: fixed(billsOf(spikeHabit)),
    variants: [
      { id: 'habit', label: 'Sells at the usual prices out of habit', sales: spikeHabit, wastes: [], note: 'Everything sells because the owner\'s prices are lower than the neighbours\'.' },
      { id: 'repriced', label: 'Re-prices when the Sell screen turns red', sales: spikeRepriced, wastes: [], note: 'A few kg of each fish are left for tomorrow; seer and trevally are still fresh.' },
    ],
    lesson: 'Selling out is not the same as making money. At the old prices prawn and trevally sell below landed cost and the day is a loss. The Sell screen shows the colour (red below cost, amber low margin) without customers seeing the numbers, so the owner can raise prices with confidence.',
    appHelps: ['Sell: Good / Low margin / Below cost colour per price, numbers hidden from customers', 'Sell: break-even and target-margin price chips (tap to fill)', 'Buy: landed cost includes the trip costs'],
    appGaps: ['No harbor price history to show how far today\'s rate is above normal'],
  },
  {
    id: 'last-day-stock', takeaway: 'Selling near break-even beats throwing fish away', title: 'Last-day stock: sell at break-even or throw it away', titleShort: 'Discount or throw', date: '2026-12-19', weekday: 'Saturday', outcome: 'compare',
    story: 'Seven kg of trevally bought on Thursday must go today. A normal Saturday otherwise. By 5 pm, 4 kg of the old trevally and 3 kg of sardine are still on the counter. Two ways the evening can go.',
    customers: billsOf(satBase),
    opening: { daysAgo: 2, note: 'Trevally left from Thursday, landed cost about ₹396/kg', lines: [{ variety: 'Trevally', kg: 7, landedCostPerKg: 396, shelfLifeDays: 2 }] },
    purchase: { time: '05:30', trip: PROFILE.usualTrip, lines: [B('Seer', 7, 800, 2), B('Pomfret', 6, 600, 2), B('Mackerel', 20, 180, 1), B('Prawn', 8, 380, 1), B('Sardine', 12, 120, 1)] },
    expenses: fixed(billsOf(satBase)),
    variants: [
      {
        id: 'throw', label: 'Holds the price, throws the rest at night', sales: satBase,
        wastes: [
          { variety: 'Trevally', kg: 4, reason: 'expired', note: 'Past its sell-by day', fromOpening: true },
          { variety: 'Sardine', kg: 3, reason: 'unsold', note: 'Soft by night' },
        ],
      },
      {
        id: 'clear', label: 'Clears it from 5 pm near break-even', note: 'Prices chosen with the break-even chip on Sell.',
        sales: [...satBase,
          S('Trevally', 4, 400, 'cash', 6, 0, '17:30', 'Evening clearance near break-even'),
          S('Sardine', 3, 130, 'cash', 4, 0, '18:00', 'Evening clearance near break-even')],
        wastes: [],
      },
    ],
    lesson: 'Fish that cannot be sold tomorrow is worth only what it fetches today. Selling it near break-even recovers the money that throwing it away loses. Stock shows what must go today, and the break-even chip shows how low the price can go.',
    appHelps: ['Stock: "Sell today" badge and sell-first card', 'Sell: break-even chip (landed cost) to set a clearance price', 'Sell: oldest stock is costed first (first in, first out)'],
    appGaps: ['Clearance sales are ordinary sales; no discount marker or "lost to clearance" figure'],
  },
  {
    id: 'sunday-rush', takeaway: 'Biggest day; cleaning charges and UPI need tracking', title: 'Sunday rush: biggest day, extra helpers and covers', titleShort: 'Sunday rush', date: '2026-12-20', weekday: 'Sunday', outcome: 'profit',
    story: 'The busiest day of the week. The owner buys 133 kg across eight fish in a bigger vehicle, hires two extra helpers to clean and cut, and nearly every customer pays for cleaning. About 230 customers; about half the money comes by UPI.',
    customers: billsOf(sunday),
    purchase: {
      time: '04:45', trip: { harbor: 'Kasimedu', transport: 800, harborIce: 450, loading: 300 },
      lines: [B('Seer', 15, 800, 2), B('Pomfret', 10, 600, 2), B('Trevally', 20, 380, 2), B('Red snapper', 15, 300, 2), B('Mackerel', 30, 180, 1), B('Prawn', 15, 380, 1), B('Sardine', 20, 120, 1), B('Squid', 8, 320, 2)],
    },
    expenses: [
      ...fixed(billsOf(sunday), { ice: 350, other: 150, otherNote: 'Water, banana leaf, tea for helpers' }),
      { category: 'wages', amount: 2 * PROFILE.extraHelperWagePerDay, note: 'Two extra Sunday helpers at ₹500' },
    ],
    variants: [{ id: 'main', label: 'What happened', sales: sunday, wastes: [] }],
    lesson: 'Cleaning charges add thousands of rupees on a Sunday and are real income; extra wages and covers are real costs. With half the money coming by UPI, the cash-in-drawer figure tells the owner exactly how much cash to expect at closing.',
    appHelps: ['Sell: cleaning charge chips per sale, counted as income', 'Accounts > Day: cash vs UPI totals and cash that should be in the drawer', 'Accounts > Expenses: extra wages and covers as separate lines'],
    appGaps: ['Cash in drawer does not include the morning\'s opening cash or the cash paid at the harbor'],
  },
];

// ---------- Run through the app's own logic ----------
async function main() {
  const { addPurchase, addSale, addWaste, periodReport, stockRows, round2, marginPct, priceForMargin, DAY, startOfDay } = logic;

  const at = (date: string, hhmm: string) => new Date(`${date}T${hhmm}:00`).getTime();

  const runVariant = (sc: Scenario, v: Variant) => {
    let s = types.emptyState();
    s = { ...s, settings: { ...s.settings, targetMarginPct: PROFILE.targetMarginPct } };
    if (sc.opening) {
      const d = new Date(at(sc.date, '05:30') - sc.opening.daysAgo * DAY).toISOString().slice(0, 10);
      s = addPurchase(s, {
        date: at(d, '05:30'), harbor: 'Carried over', extraCost: 0,
        lines: sc.opening.lines.map((l) => ({ variety: l.variety, qty: l.kg, rawCostPerKg: l.landedCostPerKg, shelfLifeDays: l.shelfLifeDays })),
      });
    }
    const t = sc.purchase.trip;
    const tripTotal = t.transport + t.harborIce + t.loading + (t.other ?? 0);
    s = addPurchase(s, {
      date: at(sc.date, sc.purchase.time), harbor: t.harbor, extraCost: tripTotal,
      lines: sc.purchase.lines.map((l) => ({ variety: l.variety, qty: l.kg, rawCostPerKg: l.harborRatePerKg, shelfLifeDays: l.shelfLifeDays })),
    });
    const landed = new Map<string, number>();
    s.batches.filter((b: any) => b.purchasedAt === at(sc.date, sc.purchase.time)).forEach((b: any) => landed.set(b.variety, b.costPerKg));

    const saleRows: any[] = [];
    for (const x of [...v.sales].sort((a, b) => a.time.localeCompare(b.time))) {
      const r = addSale(s, { variety: x.variety, qty: x.kg, pricePerKg: x.pricePerKg, date: at(sc.date, x.time), payment: x.payment, cleaning: x.cleaning });
      if (r.error) throw new Error(`${sc.id}/${v.id}: ${r.error} (${x.variety} ${x.kg} kg)`);
      s = r.state;
      const unitCost = round2(logic.allocCost(r.sale.allocations) / x.kg);
      const m = marginPct(x.pricePerKg, unitCost);
      const signal = x.pricePerKg < unitCost ? 'below-cost' : m < PROFILE.targetMarginPct ? 'low-margin' : 'good';
      saleRows.push({ ...x, fishCostPerKg: unitCost, marginPct: m, sellScreenSignal: signal, priceForTargetMargin: priceForMargin(unitCost, PROFILE.targetMarginPct) });
    }
    for (const w of v.wastes) {
      const b = s.batches.find((bb: any) => bb.variety === w.variety && logic.remaining(bb, s) > 0 &&
        (w.fromOpening ? bb.purchasedAt < startOfDay(at(sc.date, '00:00')) : bb.purchasedAt >= startOfDay(at(sc.date, '00:00'))));
      if (!b) throw new Error(`${sc.id}/${v.id}: no stock to write off for ${w.variety}`);
      const left = logic.remaining(b, s);
      if (left + 1e-9 < w.kg) throw new Error(`${sc.id}/${v.id}: only ${left} kg ${w.variety} left to write off, wanted ${w.kg}`);
      s = addWaste(s, { batchId: b.id, qty: w.kg, reason: w.reason, date: at(sc.date, '20:00') });
    }
    for (const e of [...sc.expenses, ...(v.extraExpenses ?? [])]) {
      const r = money.addExpense(s, { category: e.category, amount: e.amount, note: e.note, date: at(sc.date, '20:30') });
      if (r.error) throw new Error(r.error);
      s = r.state;
    }
    { const st: any = { ...s, settings: { ...s.settings, lastBackupAt: at(sc.date, '06:00') } };
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, `${sc.id}--${v.id}.json`), JSON.stringify(toChunks(st))); }
    const { start, end } = logic.dayRange(at(sc.date, '12:00'));
    const rep = periodReport(s, start, end);
    const fixedCosts = round2([...sc.expenses, ...(v.extraExpenses ?? [])].reduce((a, e) => a + e.amount, 0));
    const leftover = stockRows(s).map((r: any) => ({ variety: r.variety, kg: r.qty, valueAtCost: r.value }));
    const kgBought = round2(sc.purchase.lines.reduce((a, l) => a + l.kg, 0));
    const kgSold = round2(v.sales.reduce((a, x) => a + x.kg, 0));
    return {
      id: v.id, label: v.label, ...(v.note ? { note: v.note } : {}),
      sales: saleRows, wastes: v.wastes,
      result: {
        fishSales: rep.revenue,
        cleaningIncome: rep.cleaningIncome,
        totalTakings: round2(rep.revenue + rep.cleaningIncome),
        fishCostOfSold: rep.cogs,
        grossFishProfit: rep.grossProfit,
        wastageLoss: rep.wasteCost,
        shopExpenses: rep.expenses,
        netProfit: rep.netProfit,
        netMarginPct: rep.marginPct,
        cashSales: rep.cashSales,
        upiSales: rep.upiSales,
        cashInDrawer: rep.cashInHand,
        kgBought, kgSold, kgWasted: round2(v.wastes.reduce((a, w) => a + w.kg, 0)),
        leftoverStock: leftover,
        leftoverValueAtCost: round2(leftover.reduce((a: number, r: any) => a + r.valueAtCost, 0)),
        dayExpensesCheck: fixedCosts,
        outcome: rep.netProfit >= 0 ? 'profit' : 'loss',
      },
      landedCostPerKg: Object.fromEntries(landed),
    };
  };

  const out = SCENARIOS.map((sc) => {
    const t = sc.purchase.trip;
    const tripTotal = t.transport + t.harborIce + t.loading + (t.other ?? 0);
    const variants = sc.variants.map((v) => runVariant(sc, v));
    const harborValue = round2(sc.purchase.lines.reduce((a, l) => a + l.kg * l.harborRatePerKg, 0));
    return {
      id: sc.id, title: sc.title, titleShort: sc.titleShort, date: sc.date, weekday: sc.weekday, outcome: sc.outcome,
      story: sc.story, customers: sc.customers,
      ...(sc.opening ? { openingStock: sc.opening } : {}),
      purchase: {
        time: sc.purchase.time, harbor: t.harbor,
        lines: sc.purchase.lines.map((l) => ({ ...l, landedCostPerKg: variants[0].landedCostPerKg[l.variety] })),
        harborValue, tripCosts: { transport: t.transport, harborIce: t.harborIce, loading: t.loading, total: tripTotal },
        totalPaidAtHarbor: round2(harborValue + tripTotal),
      },
      expenses: sc.expenses,
      variants: variants.map(({ landedCostPerKg: _l, ...rest }) => rest),
      takeaway: sc.takeaway, lesson: sc.lesson, appHelps: sc.appHelps, appGaps: sc.appGaps,
    };
  });

  const doc = {
    schemaVersion: 1,
    generated: '2026-12-16',
    about: 'Day scenarios for the Profitsh owner pitch. Every result was computed with the app\'s own src/lib logic (addPurchase, addSale, addWaste, addExpense, periodReport) on branch claude/pilot-ready-v1-1, so it matches Accounts > Day. Each scenario and each variant is computed on a fresh book: no stock carries between scenarios. Prices are illustrative, not market data.',
    currency: 'INR',
    priceNote: 'Harbor and counter prices are illustrative for a Chennai shop in December. For scale, a DT Next report on 26 Oct 2026 listed Kasimedu prices of seer ₹950, trevally ₹500, red snapper ₹350, mackerel ₹250, prawn ₹250–₹600, squid ₹400 per kg on a low-supply Sunday.',
    priceSource: 'https://www.dtnext.in/news/chennai/kasimedu-fish-prices-rise-amid-low-supply-seer-fish-sells-at-rs-950-per-kg',
    shopProfile: PROFILE,
    howToLoad: {
      purchase: 'addPurchase({ date, harbor, extraCost: tripCosts.total, lines: [{ variety, qty: kg, rawCostPerKg: harborRatePerKg, shelfLifeDays }] })',
      openingStock: 'addPurchase dated daysAgo before, extraCost 0, rawCostPerKg = landedCostPerKg',
      sale: 'addSale({ variety, qty: kg, pricePerKg, date, payment, cleaning }) — each line is the total of `bills` customers; split it into single sales for a realistic list',
      waste: 'addWaste({ batchId, qty: kg, reason, date }) on the batch from this day (or the opening batch when fromOpening)',
      expense: 'addExpense({ category, amount, note, date })',
      caution: 'If several scenarios are loaded into one book, leftover stock from one day is sold first (first in, first out) on the next, so later days will not match these results exactly.',
    },
    scenarios: out,
  };
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'scenarios.json'), JSON.stringify(doc, null, 2) + '\n');
  fs.writeFileSync(path.join(outDir, 'README.md'), renderMd(doc));
  for (const sc of out) for (const v of sc.variants)
    console.log(`${sc.id}/${v.id}: sales ${v.result.fishSales} clean ${v.result.cleaningIncome} cogs ${v.result.fishCostOfSold} waste ${v.result.wastageLoss} exp ${v.result.shopExpenses} NET ${v.result.netProfit} (${v.result.netMarginPct}%) cash ${v.result.cashSales} upi ${v.result.upiSales} drawer ${v.result.cashInDrawer} left ${v.result.leftoverValueAtCost}`);
}

// ---------- Markdown ----------
const inr = (n: number) => {
  const neg = n < 0; const w = Math.round(Math.abs(n)).toString(); const l3 = w.slice(-3); const r = w.slice(0, -3);
  return `${neg ? '−' : ''}₹${r ? r.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + l3 : l3}`;
};
const CAT: Record<string, string> = { rent: 'Rent', wages: 'Wages', covers: 'Covers', ice: 'Ice', power: 'Power', other: 'Other' };
const SIG: Record<string, string> = { 'below-cost': '🔴 Below cost', 'low-margin': '🟠 Low margin', good: '🟢 Good' };

function renderMd(doc: any): string {
  const p = doc.shopProfile;
  const L: string[] = [];
  L.push('# Owner pitch: a week of fish shop days in Profitsh', '');
  L.push('_Generated 16 Dec 2026 from `scenarios.json`. Every rupee below was computed with the app\'s own accounting code (v1.1, branch `claude/pilot-ready-v1-1`), so the numbers match what **Accounts → Day** shows if the same entries are made. Prices are illustrative._', '');
  L.push('## The shop', '');
  L.push(`${p.name}. Buys at ${p.usualTrip.harbor} early morning, sells at the counter, customers pay cash or UPI on the spot (no credit).`, '');
  L.push('| Daily cost | Amount | How it is worked out |', '|---|---:|---|');
  L.push(`| Rent | ${inr(p.rentPerDay)} | ${inr(p.monthlyRent)} a month ÷ 30 |`);
  L.push(`| Helper / cutter wage | ${inr(p.helperWagePerDay)} | Paid daily; Sundays add two helpers at ${inr(p.extraHelperWagePerDay)} |`);
  L.push(`| Carry covers (bags) | ₹1.50 each | About one per customer: ${inr(50)} on a slow day, ${inr(350)} on a Sunday |`);
  L.push(`| Display ice at the shop | ${inr(p.shopIcePerDay)} | Harbor ice for the trip is a trip cost, not this |`);
  L.push(`| Power | ${inr(p.powerPerDay)} | ${inr(p.monthlyPower)} a month ÷ 30 (freezer, lights) |`);
  L.push(`| Other | ${inr(p.otherPerDay)} | Water, newspaper / banana leaf, cleaning |`);
  L.push(`| **Total to open the shop** | **about ${inr(p.rentPerDay + p.helperWagePerDay + 150 + p.shopIcePerDay + p.powerPerDay + p.otherPerDay)}** | before buying a single fish |`, '');
  L.push(`Trip costs on a normal day: transport ${inr(p.usualTrip.transport)}, harbor ice ${inr(p.usualTrip.harborIce)}, loading ${inr(p.usualTrip.loading)}. The app spreads them over the fish by value, so each fish's **landed cost** includes them. Sell screen colours use a ${p.targetMarginPct}% target margin (set in Accounts → Settings; the app default is 25%).`, '');

  L.push('## The week at a glance', '');
  L.push('| Day | Scenario | Takings | Net profit | What it shows |', '|---|---|---:|---:|---|');
  for (const sc of [...doc.scenarios].sort((a: any, b: any) => a.date.localeCompare(b.date))) for (const v of sc.variants) {
    const name = sc.variants.length > 1 ? `${sc.titleShort}: ${v.label.toLowerCase()}` : sc.titleShort;
    L.push(`| ${sc.weekday.slice(0, 3)} ${sc.date.slice(8)} Dec | ${name} | ${inr(v.result.totalTakings)} | **${inr(v.result.netProfit)}** | ${sc.takeaway} |`);
  }
  L.push('', '_Each day is worked out on its own; the two-way days show both choices side by side._', '');

  doc.scenarios.forEach((sc: any, i: number) => {
    L.push(`## ${i + 1}. ${sc.title}`, '');
    L.push(`**${sc.weekday}, ${Number(sc.date.slice(8))} Dec · about ${sc.customers} customers**`, '');
    L.push(sc.story, '');
    if (sc.openingStock) L.push(`Opening stock: ${sc.openingStock.lines.map((l: any) => `${l.kg} kg ${l.variety}`).join(', ')} (${sc.openingStock.note}).`, '');
    L.push(`**At the harbor (${sc.purchase.time})**`, '');
    L.push('| Fish | kg | Harbor rate | Landed cost/kg | Shelf life |', '|---|---:|---:|---:|---:|');
    for (const l of sc.purchase.lines) L.push(`| ${l.variety} | ${l.kg} | ${inr(l.harborRatePerKg)} | ${inr(l.landedCostPerKg)} | ${l.shelfLifeDays} day${l.shelfLifeDays > 1 ? 's' : ''} |`);
    const tc = sc.purchase.tripCosts;
    L.push('', `Fish ${inr(sc.purchase.harborValue)} + trip costs ${inr(tc.total)} (transport ${inr(tc.transport)}, harbor ice ${inr(tc.harborIce)}, loading ${inr(tc.loading)}) = **${inr(sc.purchase.totalPaidAtHarbor)} paid at the harbor**.`, '');
    L.push('**Shop expenses for the day**', '');
    L.push(sc.expenses.map((e: any) => `${CAT[e.category]} ${inr(e.amount)}`).join(' · ') + ` = **${inr(sc.expenses.reduce((a: number, e: any) => a + e.amount, 0))}**`, '');

    for (const v of sc.variants) {
      if (sc.variants.length > 1) L.push(`### ${v.label}`, '', ...(v.note ? [v.note, ''] : []));
      const by = new Map<string, any>();
      for (const x of v.sales) {
        const k = `${x.variety}|${x.pricePerKg}`;
        const r = by.get(k) ?? { variety: x.variety, price: x.pricePerKg, kg: 0, bills: 0, cleaning: 0, cost: x.fishCostPerKg, signal: x.sellScreenSignal, note: x.note };
        r.kg += x.kg; r.bills += x.bills; r.cleaning += x.cleaning; by.set(k, r);
      }
      L.push('| Fish sold | kg | Price/kg | Fish cost/kg | Sell screen | Cleaning |', '|---|---:|---:|---:|---|---:|');
      for (const r of by.values()) L.push(`| ${r.variety}${r.note ? ' (evening)' : ''} | ${Math.round(r.kg * 1000) / 1000} | ${inr(r.price)} | ${inr(r.cost)} | ${SIG[r.signal]} | ${inr(r.cleaning)} |`);
      if (v.wastes.length) {
        L.push('', `Written off: ${v.wastes.map((w: any) => `${w.kg} kg ${w.variety} (${w.reason === 'free' ? 'given free' : w.reason}, ${w.note.toLowerCase()})`).join('; ')}.`);
      }
      const r = v.result;
      L.push('', '| Day close | |', '|---|---:|');
      L.push(`| Fish sales | ${inr(r.fishSales)} |`);
      L.push(`| Cleaning charges | ${inr(r.cleaningIncome)} |`);
      L.push(`| Fish cost of what sold | −${inr(r.fishCostOfSold).replace('−', '')} |`);
      if (r.wastageLoss) L.push(`| Wastage loss | −${inr(r.wastageLoss)} |`);
      L.push(`| Shop expenses | −${inr(r.shopExpenses)} |`);
      L.push(`| **Net ${r.netProfit >= 0 ? 'profit' : 'loss'}** | **${inr(r.netProfit)}** (${r.netMarginPct}%) |`);
      L.push(`| Cash / UPI received | ${inr(r.cashSales)} / ${inr(r.upiSales)} |`);
      L.push(`| Cash that should be in the drawer | ${inr(r.cashInDrawer)} |`);
      L.push(`| Fish left for tomorrow (at cost) | ${r.leftoverStock.length ? `${inr(r.leftoverValueAtCost)}: ${r.leftoverStock.map((x: any) => `${x.kg} kg ${x.variety}`).join(', ')}` : 'none'} |`, '');
    }
    if (sc.variants.length > 1) {
      const [a, b] = sc.variants;
      L.push(`**Difference:** ${inr(b.result.netProfit - a.result.netProfit)} more when the owner chooses "${b.label}".`, '');
    }
    L.push(`**What the owner learns:** ${sc.lesson}`, '');
    L.push(`**Where Profitsh helps:** ${sc.appHelps.join('; ')}.`, '');
    L.push(`**Not in the app yet:** ${sc.appGaps.join('; ')}.`, '');
  });

  L.push('## What v1.1 already records (checked in the code)', '');
  L.push('| Everyday item | In the app? | Where |', '|---|---|---|');
  const rows: [string, string, string][] = [
    ['Harbor purchase, several fish, per kg or lot total', 'Yes', 'Buy'],
    ['Transport, harbor ice, loading', 'Yes, as one trip-cost total spread into landed cost', 'Buy → Trip costs'],
    ['Shelf life, days left, what to sell first', 'Yes', 'Stock'],
    ['Sale by weight or "₹500 worth", price per sale', 'Yes', 'Sell'],
    ['Cleaning / cutting charge', 'Yes, counted as income', 'Sell'],
    ['Cash or UPI per sale', 'Yes', 'Sell'],
    ['Below cost / low margin warning without showing numbers', 'Yes (Show cost toggle)', 'Sell'],
    ['Break-even and target-margin price', 'Yes, fish landed cost only', 'Sell (Show cost on)'],
    ['Spoiled, expired, unsold, given-free fish', 'Yes, with reason', 'Stock → Write off'],
    ['Rent, wages, covers, shop ice, power, other', 'Yes, typed as dated expenses', 'Accounts → Expenses'],
    ['Net profit after expenses and wastage, per day and week', 'Yes', 'Accounts → Day / Week'],
    ['Cash that should be in the drawer', 'Yes: cash sales − expenses', 'Accounts → Day'],
    ['Leftover stock carried to the next day', 'Yes, first in, first out', 'Stock / Sell'],
  ];
  for (const r of rows) L.push(`| ${r[0]} | ${r[1]} | ${r[2]} |`);
  L.push('', '## Gaps these scenarios expose', '');
  const gaps = [
    '**No fixed daily costs.** Rent, wages and power have to be typed every day. Typing the ₹15,000 monthly rent once makes that day or week look like a big loss, and there is no Month view to average it out.',
    '**Break-even ignores shop costs.** The Sell screen\'s break-even is the fish\'s landed cost. Nothing tells the owner "you need about ₹X of sales today to cover rent, wages, ice and power" (the slow-day loss).',
    '**Cash in drawer is partial.** It is cash sales minus shop expenses. It leaves out the opening cash in the drawer and the cash paid at the harbor for fish and trip costs.',
    '**Trip costs are one number.** Transport, harbor ice and loading are entered as a single total, so the owner cannot later see which one went up.',
    '**No discount or clearance marker.** An evening price cut is an ordinary sale; the app cannot say how much was given up to clear stock.',
    '**Wastage reasons are not totalled.** Reasons are saved per write-off, but no screen adds up "spoiled this week" vs "given free".',
    '**No harbor price history.** The owner cannot see that today\'s seer rate is 25% above last week\'s.',
  ];
  gaps.forEach((g, i) => L.push(`${i + 1}. ${g}`));
  L.push('', '## Notes for the deck and demo data', '');
  L.push('- Colours here use a 20% target margin. At the app\'s default 25%, most normal prices (seer at ₹1,050 is about 20%) show 🟠 Low margin, so set the target to 20% in Accounts → Settings before taking screenshots, or say in the deck that each owner sets the target.');
  L.push('- Each `sales` line in `scenarios.json` is the total for `bills` customers. Split it into single sales (cleaning shared between them) for a realistic sales list.');
  L.push('- Loading several scenarios into one book changes later days, because leftover stock is sold first. Load one scenario per book, or accept small differences.');
  L.push(`- Price source for scale: [DT Next, Kasimedu prices, 26 Oct 2026](${doc.priceSource}).`, '');
  return L.join('\n');
}

main().catch((e) => { console.error(e); process.exit(1); });
