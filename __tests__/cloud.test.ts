import { expect, test } from '@jest/globals';
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  applySent,
  batchChanges,
  cloudPaths,
  dayKey,
  daySummaries,
  diffPaths,
  readCloudConfig,
  safeKey,
} from '../src/lib/cloud';
import { addPurchase, addSale, addWaste, dayRange, deleteSale, periodReport, startOfDay } from '../src/lib/logic';
import { addExpense } from '../src/lib/money';
import { emptyState, State } from '../src/lib/types';

const mon = startOfDay(new Date(2026, 10, 16).getTime()); // Mon 16 Nov 2026
const noon = mon + 12 * 3600e3;

const day = (): State => {
  let s = addPurchase(emptyState(), {
    date: mon + 6 * 3600e3, harbor: 'H', extraCost: 0,
    lines: [{ variety: 'Seer', qty: 10, rawCostPerKg: 500, shelfLifeDays: 2 }],
  });
  s = addSale(s, { variety: 'Seer', qty: 2, pricePerKg: 700, date: noon, payment: 'cash', cleaning: 30 }).state;
  s = addSale(s, { variety: 'Seer', qty: 1, pricePerKg: 700, date: noon + 1, payment: 'upi' }).state;
  s = addExpense(s, { category: 'ice', amount: 200, date: noon + 4 }).state;
  s = addWaste(s, { batchId: s.batches[0].id, qty: 1, reason: 'spoiled', date: noon + 5 });
  return s;
};

const json = (v: unknown) => JSON.parse(JSON.stringify(v));

test('config: sync is off unless api key, project and database URL are all set', () => {
  expect(readCloudConfig({})).toBeNull();
  expect(readCloudConfig({ apiKey: 'k', projectId: 'p' })).toBeNull();
  expect(readCloudConfig({ apiKey: 'k', projectId: 'p', databaseURL: 'not a url' })).toBeNull();
  const c = readCloudConfig({ apiKey: ' k ', projectId: 'p', databaseURL: 'https://p-default-rtdb.asia-southeast1.firebasedatabase.app/' });
  expect(c).toEqual({
    apiKey: 'k', projectId: 'p', databaseURL: 'https://p-default-rtdb.asia-southeast1.firebasedatabase.app',
    authDomain: 'p.firebaseapp.com', appId: undefined,
  });
});

test('day summary matches Accounts > Day', () => {
  const s = day();
  const sum = daySummaries(s)[dayKey(noon)];
  const { start, end } = dayRange(noon);
  const r = periodReport(s, start, end);
  expect(sum.fishSales).toBe(r.revenue);
  expect(sum.cleaning).toBe(r.cleaningIncome);
  expect(sum.cost).toBe(r.cogs);
  expect(sum.wasteCost).toBe(r.wasteCost);
  expect(sum.expenses).toBe(r.expenses);
  expect(sum.netProfit).toBe(r.netProfit);
  expect(sum.cash).toBe(r.cashSales);
  expect(sum.upi).toBe(r.upiSales);
  expect(sum.cashInDrawer).toBe(r.cashInHand);
  expect(sum.bills).toBe(2);
  expect(sum.expensesBy).toEqual({ ice: 200 });
});

test('paths: one per record, grouped by day; every key and value is valid for Firebase', () => {
  let s = day();
  s = { ...s, settings: { ...s.settings, defaultShelfLife: { 'Prawn (L.)': 2, 'a/b': 1 } } };
  const p = cloudPaths(s);
  const d = dayKey(noon);
  expect(Object.keys(p).filter((k) => k.startsWith(`sales/${d}/`))).toHaveLength(2);
  expect(Object.keys(p).filter((k) => k.startsWith('batches/'))).toHaveLength(1);
  expect(p[`days/${d}`]).toBeDefined();
  expect((p.settings as { defaultShelfLife: unknown[] }).defaultShelfLife).toEqual([
    { variety: 'Prawn (L.)', days: 2 },
    { variety: 'a/b', days: 1 },
  ]);
  expect(p.stockNow).toEqual([expect.objectContaining({ variety: 'Seer', kg: 6 })]);
  const badKey = /[.$#[\]]/;
  const walk = (v: unknown) => {
    if (v === undefined) throw new Error('undefined value');
    if (v && typeof v === 'object')
      for (const [k, x] of Object.entries(v)) {
        expect(badKey.test(k) || k.includes('/')).toBe(false);
        walk(x);
      }
  };
  for (const [path, v] of Object.entries(p)) {
    expect(badKey.test(path)).toBe(false);
    walk(v);
    expect(json(v)).toEqual(v);
  }
  expect(safeKey('a.b/c#d$e[f]')).toBe('a_b_c_d_e_f_');
});

test('diff: first sync sends everything, then only what changed; deletes send null', () => {
  let s = day();
  const all = diffPaths({}, cloudPaths(s));
  expect(all.length).toBe(Object.keys(cloudPaths(s)).length);
  let sent = applySent({}, all);
  expect(diffPaths(sent, cloudPaths(s))).toEqual([]);

  // A new sale: the sale itself, that day's summary and the stock left change. Nothing else.
  s = addSale(s, { variety: 'Seer', qty: 1, pricePerKg: 720, date: noon + 9, payment: 'cash' }).state;
  const ch = diffPaths(sent, cloudPaths(s));
  const id = s.sales[s.sales.length - 1].id;
  expect(ch.map((c) => c.path).sort()).toEqual([`days/${dayKey(noon)}`, `sales/${dayKey(noon)}/${id}`, 'stockNow'].sort());
  sent = applySent(sent, ch);

  // Undo the sale: its path is removed.
  s = deleteSale(s, id);
  const del = diffPaths(sent, cloudPaths(s));
  expect(del.find((c) => c.path.endsWith(id))).toEqual({ path: `sales/${dayKey(noon)}/${id}`, value: null, print: null });
  sent = applySent(sent, del);
  expect(Object.keys(sent).some((k) => k.endsWith(id))).toBe(false);
});

test('batches stay under size limits', () => {
  const changes = Array.from({ length: 1000 }, (_, i) => ({ path: `p/${i}`, value: { n: i }, print: String(i) }));
  const b = batchChanges(changes, 300);
  expect(b.map((x) => x.length)).toEqual([300, 300, 300, 100]);
  const big = batchChanges([{ path: 'a', value: 'x'.repeat(400), print: '1' }, { path: 'b', value: 'y'.repeat(400), print: '2' }], 300, 500);
  expect(big.length).toBe(2);
});

type Rule = { [k: string]: Rule | string | boolean };

/** Where a key lands in the rules tree: its named child, else the $wildcard child. */
const child = (node: Rule, key: string): Rule | null => {
  if (node[key] && typeof node[key] === 'object') return node[key] as Rule;
  const wild = Object.keys(node).find((k) => k.startsWith('$'));
  return wild ? (node[wild] as Rule) : null;
};

/** Every key the app writes must land on a rules node that doesn't refuse it outright. */
const unknownKeys = (rules: Rule, path: string, value: unknown): string[] => {
  let node: Rule | null = rules;
  for (const seg of path.split('/')) {
    node = node && child(node, seg);
    if (!node || node['.validate'] === false) return [path];
  }
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) =>
      node && Object.keys(node).some((r) => !r.startsWith('.')) ? unknownKeys(node, k, v).map((x) => `${path}/${x}`) : [],
    );
  }
  return [];
};

test('database rules: every path the app sends fits the layout in database.rules.json', () => {
  const rules = JSON.parse(readFileSync(join(__dirname, '..', 'database.rules.json'), 'utf8'));
  const shop = rules.rules.shops.$uid as Rule;
  const body: Record<string, unknown> = {
    'meta/appVersion': '1.2.0', 'meta/platform': 'android', 'meta/model': 'x', 'meta/lastSyncAt': 1, 'meta/lastSyncAtPhone': 1,
    ...json(cloudPaths(day())),
  };
  expect(Object.entries(body).flatMap(([p, v]) => unknownKeys(shop, p, v))).toEqual([]);
  // And a made-up folder is refused.
  expect(unknownKeys(shop, 'junk', 1)).toEqual(['junk']);
  expect(unknownKeys(shop, 'meta/extra', 1)).toEqual(['meta/extra']);
});
