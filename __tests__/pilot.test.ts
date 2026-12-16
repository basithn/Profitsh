import { expect, test } from '@jest/globals';
import { missingKeys, translate } from '../src/lib/i18n';
import { addPurchase, addSale, addWaste, dayRange, DAY, kgForAmount, periodReport, startOfDay } from '../src/lib/logic';
import { addExpense, fmtMoney } from '../src/lib/money';
import { backupDue, fromChunks, makeBackup, monthKey, normalizeState, parseBackup, toChunks } from '../src/lib/persist';
import { emptyState, State } from '../src/lib/types';

const mon = startOfDay(new Date(2026, 10, 16).getTime()); // Mon 16 Nov 2026
const noon = mon + 12 * 3600e3;

const stocked = (): State =>
  addPurchase(emptyState(), {
    date: mon + 6 * 3600e3, harbor: 'H', extraCost: 0,
    lines: [{ variety: 'Seer', qty: 10, rawCostPerKg: 500, shelfLifeDays: 2 }],
  });

test('sale validation: weight and price; only cash or UPI is recorded', () => {
  const s = stocked();
  expect(addSale(s, { variety: 'Seer', qty: 0, pricePerKg: 700, date: noon }).error).toBeDefined();
  expect(addSale(s, { variety: 'Seer', qty: 1, pricePerKg: 0, date: noon }).error).toBeDefined();
  expect(addSale(s, { variety: 'Seer', qty: 1, pricePerKg: 700, date: noon }).sale?.payment).toBe('cash');
  expect(addSale(s, { variety: 'Seer', qty: 1, pricePerKg: 700, date: noon, payment: 'upi' }).sale?.payment).toBe('upi');
});

test('day report splits money by cash / UPI, adds cleaning, subtracts expenses', () => {
  let s = stocked();
  s = addSale(s, { variety: 'Seer', qty: 2, pricePerKg: 700, date: noon, payment: 'cash', cleaning: 30 }).state;
  s = addSale(s, { variety: 'Seer', qty: 1, pricePerKg: 700, date: noon + 1, payment: 'upi' }).state;
  s = addSale(s, { variety: 'Seer', qty: 3, pricePerKg: 650, date: noon + 2, payment: 'cash' }).state;
  s = addExpense(s, { category: 'ice', amount: 200, date: noon + 4 }).state;
  s = addWaste(s, { batchId: s.batches[0].id, qty: 1, reason: 'spoiled', date: noon + 5 });

  const { start, end } = dayRange(noon);
  const r = periodReport(s, start, end);
  expect(r.revenue).toBe(2 * 700 + 700 + 3 * 650); // 4050 fish sales
  expect(r.cleaningIncome).toBe(30);
  expect(r.cashSales).toBe(1430 + 1950);
  expect(r.upiSales).toBe(700);
  expect(r.expenses).toBe(200);
  expect(r.cogs).toBe(6 * 500);
  expect(r.wasteCost).toBe(500);
  expect(r.netProfit).toBe(4050 + 30 - 3000 - 500 - 200);
  expect(r.cashInHand).toBe(1430 + 1950 - 200);

  // Next day is empty.
  const nd = dayRange(noon, 1);
  expect(nd.start).toBe(mon + DAY);
  expect(periodReport(s, nd.start, nd.end).revenue).toBe(0);
});

test('sell by amount and Indian money format', () => {
  expect(kgForAmount(500, 400)).toBe(1.25);
  expect(kgForAmount(500, 0)).toBe(0);
  expect(fmtMoney(1234567)).toBe('₹12,34,567');
  expect(fmtMoney(999)).toBe('₹999');
  expect(fmtMoney(-1500.4)).toBe('-₹1,500');
});

test('storage chunks round-trip and split by month', () => {
  let s = stocked();
  s = addSale(s, { variety: 'Seer', qty: 1, pricePerKg: 700, date: noon }).state;
  s = addSale(s, { variety: 'Seer', qty: 1, pricePerKg: 700, date: startOfDay(new Date(2026, 11, 2).getTime()) + 3600e3 }).state;
  s = addExpense(s, { category: 'rent', amount: 3000, date: noon }).state;
  const chunks = toChunks(s);
  expect(Object.keys(chunks).sort()).toEqual(['core.json', 'log-2026-11.json', 'log-2026-12.json']);
  expect(monthKey(noon)).toBe('log-2026-11.json');
  expect(fromChunks(chunks)).toEqual(s);
  expect(fromChunks({})).toBeNull();
});

test('v1.0 data (single object, no new fields) loads with defaults', () => {
  const v1 = { trips: [], batches: [], sales: [{ id: 'x', date: noon, variety: 'Seer', qty: 1, pricePerKg: 1, allocations: [] }], wastes: [], settings: { currency: 'Rs', targetMarginPct: 30, defaultShelfLife: {} } };
  const s = normalizeState(v1);
  expect(s.expenses).toEqual([]);
  expect(s.settings.currency).toBe('Rs');
  expect(s.settings.language).toBe('en');
  expect(s.settings.showCost).toBe(false);
});

test('data from the earlier credit test build loads with credit sales kept as cash', () => {
  const old = {
    trips: [], batches: [], wastes: [], expenses: [],
    customers: [{ id: 'c1', name: 'Ravi', createdAt: noon }],
    payments: [{ id: 'p1', date: noon, customerId: 'c1', amount: 100, mode: 'cash' }],
    sales: [
      { id: 'a', date: noon, variety: 'Seer', qty: 1, pricePerKg: 700, allocations: [], payment: 'credit', customerId: 'c1' },
      { id: 'b', date: noon, variety: 'Seer', qty: 1, pricePerKg: 700, allocations: [], payment: 'upi' },
    ],
    settings: {},
  };
  const s = normalizeState(old);
  expect(s.sales.map((x) => x.payment)).toEqual(['cash', 'upi']);
  expect(s.sales[0]).not.toHaveProperty('customerId');
  expect(s).not.toHaveProperty('customers');
  expect(s).not.toHaveProperty('payments');
});

test('backup file: make, parse, reject junk, reminder timing', () => {
  const s = stocked();
  const parsed = parseBackup(makeBackup(s, noon));
  expect('error' in parsed).toBe(false);
  if (!('error' in parsed)) {
    expect(parsed.state).toEqual(s);
    expect(parsed.summary).toEqual({ exportedAt: noon, sales: 0, batches: 1 });
  }
  expect('error' in parseBackup('not json')).toBe(true);
  expect('error' in parseBackup('{"hello":1}')).toBe(true);
  expect(backupDue(emptyState(), noon)).toBe(false);
  expect(backupDue(s, noon)).toBe(true);
  const backedUp = { ...s, settings: { ...s.settings, lastBackupAt: noon } };
  expect(backupDue(backedUp, noon + 6 * DAY)).toBe(false);
  expect(backupDue(backedUp, noon + 8 * DAY)).toBe(true);
});

test('translations: Tamil covers every key and fills in values', () => {
  expect(missingKeys('ta')).toEqual([]);
  expect(translate('en', 'onlyInStock', { qty: 3 })).toBe('Only 3 kg in stock');
  expect(translate('ta', 'cash')).toBe('பணம்');
  expect(translate('en', 'cash')).toBe('Cash');
});
