import { expect, test } from '@jest/globals';
import { demoState } from '../src/lib/demo';
import { dayRange, DAY, periodReport, remaining, startOfDay, weekRange } from '../src/lib/logic';

// Wed 16 Dec 2026, 10:30 in the morning: mid-way through a trading day.
const now = new Date(2026, 11, 16, 10, 30).getTime();
const s = demoState(now);

test('sample shop covers three weeks up to now, cash and UPI only', () => {
  expect(s.trips.length).toBe(21);
  expect(Math.min(...s.trips.map((x) => x.date))).toBeGreaterThanOrEqual(startOfDay(now) - 20 * DAY);
  const all = [...s.sales, ...s.wastes, ...s.expenses].map((x) => x.date);
  expect(Math.max(...all, ...s.trips.map((x) => x.date))).toBeLessThanOrEqual(now);
  expect(s.sales.length).toBeGreaterThan(500);
  expect(new Set(s.sales.map((x) => x.payment))).toEqual(new Set(['cash', 'upi']));
  expect(s.wastes.length).toBeGreaterThan(0);
  expect(new Set(s.expenses.map((x) => x.category))).toEqual(new Set(['ice', 'covers', 'wages', 'rent', 'power', 'other']));
});

test('sample books are consistent: every sale is covered by stock, nothing goes negative', () => {
  for (const sale of s.sales) expect(sale.allocations.reduce((a, x) => a + x.qty, 0)).toBeCloseTo(sale.qty, 3);
  for (const b of s.batches) {
    const used = s.sales.flatMap((x) => x.allocations).filter((a) => a.batchId === b.id).reduce((a, x) => a + x.qty, 0) +
      s.wastes.filter((w) => w.batchId === b.id).reduce((a, w) => a + w.qty, 0);
    expect(used).toBeLessThanOrEqual(b.qty + 1e-6);
    expect(remaining(b, s)).toBeGreaterThanOrEqual(0);
  }
});

test('numbers look like a working shop: last full week profitable, today has stock and sales', () => {
  const wk = weekRange(now, -1);
  const r = periodReport(s, wk.start, wk.end);
  expect(r.revenue).toBeGreaterThan(80000);
  expect(r.netProfit).toBeGreaterThan(0);
  expect(r.marginPct).toBeGreaterThan(10);
  expect(r.marginPct).toBeLessThan(35);
  const today = dayRange(now);
  const t = periodReport(s, today.start, today.end);
  expect(t.revenue).toBeGreaterThan(0);
  expect(s.batches.some((b) => remaining(b, s) > 0)).toBe(true);
});

test('same moment gives the same shop; owner settings carry over', () => {
  const a = demoState(now, { settings: { language: 'ta', showCost: true } });
  const b = demoState(now, { settings: { language: 'ta', showCost: true } });
  expect(a.sales.map((x) => [x.date, x.qty, x.pricePerKg, x.payment])).toEqual(b.sales.map((x) => [x.date, x.qty, x.pricePerKg, x.payment]));
  expect(a.settings.language).toBe('ta');
  expect(a.settings.showCost).toBe(true);
  expect(now - a.settings.lastBackupAt).toBeLessThan(7 * DAY);
  expect(a.settings.targetMarginPct).toBe(20); // the pitch scenarios' target
});

test('one rainy day ends in a small loss, like the slow-day pitch scenario', () => {
  const nets = Array.from({ length: 20 }, (_, i) => {
    const { start, end } = dayRange(now, -1 - i);
    return periodReport(s, start, end).netProfit;
  });
  expect(nets.filter((n) => n < 0).length).toBe(1);
  expect(Math.min(...nets)).toBeGreaterThan(-2000);
});
