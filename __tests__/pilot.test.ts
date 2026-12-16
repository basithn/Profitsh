import { expect, test } from '@jest/globals';
import { missingKeys, translate } from '../src/lib/i18n';
import { addPurchase, addSale, addWaste, dayRange, DAY, kgForAmount, periodReport, startOfDay } from '../src/lib/logic';
import {
  addCustomer, addExpense, addPayment, creditHistory, customerBalances, deleteCustomer, fmtMoney, totalOutstanding,
} from '../src/lib/money';
import { backupDue, fromChunks, makeBackup, monthKey, normalizeState, parseBackup, toChunks } from '../src/lib/persist';
import { emptyState, State } from '../src/lib/types';

const mon = startOfDay(new Date(2026, 10, 16).getTime()); // Mon 16 Nov 2026
const noon = mon + 12 * 3600e3;

const stocked = (): State =>
  addPurchase(emptyState(), {
    date: mon + 6 * 3600e3, harbor: 'H', extraCost: 0,
    lines: [{ variety: 'Seer', qty: 10, rawCostPerKg: 500, shelfLifeDays: 2 }],
  });

test('sale validation: weight, price, and credit needs a known customer', () => {
  const s = stocked();
  expect(addSale(s, { variety: 'Seer', qty: 0, pricePerKg: 700, date: noon }).error).toBeDefined();
  expect(addSale(s, { variety: 'Seer', qty: 1, pricePerKg: 0, date: noon }).error).toBeDefined();
  expect(addSale(s, { variety: 'Seer', qty: 1, pricePerKg: 700, date: noon, payment: 'credit' }).error).toMatch(/customer/);
  const { state, id } = addCustomer(s, '  Ravi  hotel ', noon);
  const r = addSale(state, { variety: 'Seer', qty: 1, pricePerKg: 700, date: noon, payment: 'credit', customerId: id });
  expect(r.error).toBeUndefined();
  expect(r.sale?.customerId).toBe(id);
  expect(state.customers[0].name).toBe('Ravi hotel');
  // Adding the same name again reuses the customer.
  expect(addCustomer(state, 'ravi HOTEL', noon).id).toBe(id);
});

test('day report splits money by cash / UPI / credit, adds cleaning, subtracts expenses', () => {
  let s = stocked();
  const c = addCustomer(s, 'Mess', noon);
  s = c.state;
  s = addSale(s, { variety: 'Seer', qty: 2, pricePerKg: 700, date: noon, payment: 'cash', cleaning: 30 }).state;
  s = addSale(s, { variety: 'Seer', qty: 1, pricePerKg: 700, date: noon + 1, payment: 'upi' }).state;
  s = addSale(s, { variety: 'Seer', qty: 3, pricePerKg: 650, date: noon + 2, payment: 'credit', customerId: c.id }).state;
  s = addPayment(s, { customerId: c.id, amount: 1000, mode: 'cash', date: noon + 3 }).state;
  s = addExpense(s, { category: 'ice', amount: 200, date: noon + 4 }).state;
  s = addWaste(s, { batchId: s.batches[0].id, qty: 1, reason: 'spoiled', date: noon + 5 });

  const { start, end } = dayRange(noon);
  const r = periodReport(s, start, end);
  expect(r.revenue).toBe(2 * 700 + 700 + 3 * 650); // 4050 fish sales
  expect(r.cleaningIncome).toBe(30);
  expect(r.cashSales).toBe(1430);
  expect(r.upiSales).toBe(700);
  expect(r.creditSales).toBe(1950);
  expect(r.collectedCash).toBe(1000);
  expect(r.expenses).toBe(200);
  expect(r.cogs).toBe(6 * 500);
  expect(r.wasteCost).toBe(500);
  expect(r.netProfit).toBe(4050 + 30 - 3000 - 500 - 200);
  expect(r.cashInHand).toBe(1430 + 1000 - 200);

  // Next day is empty.
  const nd = dayRange(noon, 1);
  expect(nd.start).toBe(mon + DAY);
  expect(periodReport(s, nd.start, nd.end).revenue).toBe(0);
});

test('credit book balances, history and safe delete', () => {
  let s = stocked();
  const a = addCustomer(s, 'A', noon);
  s = a.state;
  s = addSale(s, { variety: 'Seer', qty: 2, pricePerKg: 600, date: noon, payment: 'credit', customerId: a.id, cleaning: 40 }).state;
  expect(addPayment(s, { customerId: a.id, amount: 0, mode: 'cash', date: noon }).error).toBeDefined();
  s = addPayment(s, { customerId: a.id, amount: 500, mode: 'upi', date: noon + 10 }).state;
  const [bal] = customerBalances(s);
  expect([bal.given, bal.paid, bal.balance]).toEqual([1240, 500, 740]);
  expect(totalOutstanding(s)).toBe(740);
  expect(creditHistory(s, a.id).map((h) => h.kind)).toEqual(['payment', 'sale']);
  expect(deleteCustomer(s, a.id).error).toBeDefined();
  s = addPayment(s, { customerId: a.id, amount: 740, mode: 'cash', date: noon + 20 }).state;
  const d = deleteCustomer(s, a.id);
  expect(d.error).toBeUndefined();
  expect(d.state.customers).toHaveLength(0);
  // The sale stays in the profit history.
  expect(d.state.sales).toHaveLength(1);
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
  expect(s.customers).toEqual([]);
  expect(s.expenses).toEqual([]);
  expect(s.settings.currency).toBe('Rs');
  expect(s.settings.language).toBe('en');
  expect(s.settings.showCost).toBe(false);
});

test('backup file: make, parse, reject junk, reminder timing', () => {
  const s = stocked();
  const parsed = parseBackup(makeBackup(s, noon));
  expect('error' in parsed).toBe(false);
  if (!('error' in parsed)) {
    expect(parsed.state).toEqual(s);
    expect(parsed.summary).toEqual({ exportedAt: noon, sales: 0, batches: 1, customers: 0 });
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
  expect(translate('ta', 'tabCredit')).toBe('கடன்');
});
