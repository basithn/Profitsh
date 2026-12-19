import { beforeEach, expect, jest, test } from '@jest/globals';
import { demoState } from '../src/lib/demo';
import { addPurchase, addSale, addWaste, periodReport, startOfDay, stockRows, weekRange, weekReport } from '../src/lib/logic';
import { addExpense } from '../src/lib/money';
import { backupReminder, findProblem, fromChunks, makeBackup, parseBackup, toChunks } from '../src/lib/persist';
import { emptyState, State } from '../src/lib/types';
import { Books, DIR } from '../src/state/books';

// Fixes for the production readiness review (17 Dec 2026): RV-F1, RV-F2, RV-F4.

// ---------- In-memory phone storage (stands in for expo-file-system) ----------

jest.mock('expo-file-system', () => {
  const files = new Map<string, string>();
  const dirs = new Set<string>(['doc']);
  class Directory {
    uri: string;
    constructor(parent: { uri: string } | string, name: string) {
      this.uri = `${typeof parent === 'string' ? parent : parent.uri}/${name}`;
    }
    get exists() {
      return dirs.has(this.uri);
    }
    create() {
      dirs.add(this.uri);
    }
    list() {
      const out: unknown[] = [];
      for (const k of files.keys())
        if (k.startsWith(`${this.uri}/`) && !k.slice(this.uri.length + 1).includes('/'))
          out.push(new File(this, k.slice(this.uri.length + 1)));
      return out;
    }
  }
  class File {
    uri: string;
    name: string;
    constructor(parent: { uri: string }, name: string) {
      this.uri = `${parent.uri}/${name}`;
      this.name = name;
    }
    get exists() {
      return files.has(this.uri);
    }
    textSync() {
      const t = files.get(this.uri);
      if (t === undefined) throw new Error('no file');
      return t;
    }
    async write(text: string) {
      files.set(this.uri, text);
    }
    moveSync(dest: File) {
      files.set(dest.uri, this.textSync());
      files.delete(this.uri);
      this.uri = dest.uri;
    }
    async move(dest: File) {
      this.moveSync(dest);
    }
    delete() {
      files.delete(this.uri);
    }
  }
  return { Directory, File, Paths: { document: { uri: 'doc' } }, mockFiles: files, mockDirs: dirs };
});

// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require('expo-file-system') as { mockFiles: Map<string, string>; mockDirs: Set<string> };
const disk = fs.mockFiles;
const put = (name: string, text: string) => {
  fs.mockDirs.add(`doc/${DIR}`);
  disk.set(`doc/${DIR}/${name}`, text);
};
const onPhone = () => {
  const out: Record<string, string> = {};
  for (const [k, v] of disk) if (k.startsWith(`doc/${DIR}/`)) out[k.slice(`doc/${DIR}/`.length)] = v;
  return out;
};

beforeEach(() => {
  disk.clear();
  fs.mockDirs.clear();
  fs.mockDirs.add('doc');
});

// ---------- Books used in the tests ----------

const mon = startOfDay(new Date(2026, 10, 16).getTime()); // Mon 16 Nov 2026
const noon = mon + 12 * 3600e3;

/** A normal day: one purchase, two sales, a write-off and an expense (like TD-2). */
const good = (): State => {
  let s = addPurchase(emptyState(), {
    date: mon + 6 * 3600e3, harbor: 'H', extraCost: 100,
    lines: [{ variety: 'Seer', qty: 10, rawCostPerKg: 500, shelfLifeDays: 2 }],
  });
  s = addSale(s, { variety: 'Seer', qty: 2, pricePerKg: 700, date: noon, payment: 'cash', cleaning: 30 }).state;
  s = addSale(s, { variety: 'Seer', qty: 1, pricePerKg: 700, date: noon + 1, payment: 'upi' }).state;
  s = addWaste(s, { batchId: s.batches[0].id, qty: 1, reason: 'spoiled', date: noon + 2 });
  s = addExpense(s, { category: 'ice', amount: 200, date: noon + 3 }).state;
  return s;
};

/** TD-BAD from testcases/README.md: parses, but the sale has no allocations. */
const TD_BAD =
  '{"app":"profitsh","version":2,"exportedAt":1,"state":{"batches":[{"id":"b1","variety":"Seer","qty":5,"costPerKg":800,"purchasedAt":1797000000000,"expiresAt":1797100000000}],"sales":[{"id":"s1","variety":"Seer","qty":1,"pricePerKg":900,"date":1797050000000}]}}';

const backupWith = (fn: (s: Record<string, unknown[]>) => void) => {
  const s = JSON.parse(JSON.stringify(good()));
  fn(s);
  return JSON.stringify({ app: 'profitsh', version: 2, exportedAt: 1, state: s });
};

// ---------- RV-F2: damaged backups and damaged books ----------

test('RV-F2: TD-BAD is refused as damaged, not restored', () => {
  const r = parseBackup(TD_BAD);
  expect('error' in r).toBe(true);
  expect('damaged' in r && r.damaged).toBe(true);
});

test('RV-F2: each broken-record variant is refused (DATA-BKP-005)', () => {
  const variants = [
    backupWith((s) => delete (s.batches[0] as Record<string, unknown>).qty),
    backupWith((s) => ((s.sales[0] as Record<string, unknown>).allocations = 'x')),
    backupWith((s) => ((s.sales[0] as Record<string, unknown>).qty = '2')),
    backupWith((s) => ((s.sales[0] as { allocations: unknown[] }).allocations[0] = null)),
    backupWith((s) => s.sales.push(null)),
    backupWith((s) => ((s.wastes[0] as Record<string, unknown>).costPerKg = undefined)),
    backupWith((s) => ((s.expenses[0] as Record<string, unknown>).category = 'party')),
    backupWith((s) => ((s.trips[0] as Record<string, unknown>).extraCost = 'NaN')),
    backupWith((s) => ((s.batches[0] as Record<string, unknown>).expiresAt = null)),
  ];
  for (const v of variants) {
    const r = parseBackup(v);
    expect('damaged' in r && r.damaged).toBe(true);
  }
});

test('RV-F2: sound backups still restore, and their books never make the screens throw', () => {
  const now = noon + 3600e3;
  const { start, end } = weekRange(now);
  for (const text of [makeBackup(good(), now), makeBackup(demoState(now), now), JSON.stringify(good()) /* bare v1 */]) {
    const r = parseBackup(text);
    if ('error' in r) throw new Error(r.error);
    expect(findProblem(r.state)).toBeNull();
    expect(() => stockRows(r.state)).not.toThrow();
    expect(() => weekReport(r.state, start, end)).not.toThrow();
    expect(() => periodReport(r.state, start, end)).not.toThrow();
  }
});

test('RV-F2: settings of the wrong type fall back to defaults instead of breaking the app', () => {
  const r = parseBackup(
    JSON.stringify({ batches: [], sales: [], settings: { currency: 5, language: 'fr', targetMarginPct: 'x', defaultShelfLife: { Seer: 2, Bad: 'y' }, showCost: 1 } }),
  );
  if ('error' in r) throw new Error(r.error);
  expect(r.state.settings).toMatchObject({ currency: '₹', language: 'en', targetMarginPct: 25, defaultShelfLife: { Seer: 2 }, showCost: false });
});

test('RV-F2: broken records already on the phone are treated as unreadable, so the app opens with the load error instead of crashing', () => {
  const chunks = toChunks(good());
  const log = Object.keys(chunks).find((n) => n.startsWith('log-'))!;
  const broken = JSON.parse(chunks[log]);
  delete broken.sales[0].allocations;
  expect(() => fromChunks({ ...chunks, [log]: JSON.stringify(broken) })).toThrow(/damaged/);

  for (const [n, t] of Object.entries(chunks)) put(n, n === log ? JSON.stringify(broken) : t);
  const books = new Books();
  expect(books.load().kind).toBe('unreadable');
  expect(books.blocked).toBe(true);
});

// ---------- RV-F1: restore after a load error ----------

test('RV-F1: while books are unreadable nothing is written over them', async () => {
  put('core.json', '{bad');
  const books = new Books();
  expect(books.load().kind).toBe('unreadable');
  expect(await books.save(good())).toBe(false);
  expect(onPhone()).toEqual({ 'core.json': '{bad' });
});

test('RV-F1: restoring after a load error saves the restored books and keeps the unreadable files aside', async () => {
  put('core.json', '{bad');
  put('log-2026-10.json', '{"sales":[]}');
  const books = new Books();
  expect(books.load().kind).toBe('unreadable');

  // What StoreProvider.replace does on Restore.
  expect(books.unblock(12345)).toBe(true);
  expect(books.blocked).toBe(false);
  const restored = good();
  expect(await books.save(restored)).toBe(true);

  // Only the restored books are in the books folder; the old files are kept in a side folder.
  expect(onPhone()).toEqual(toChunks(restored));
  expect(disk.get(`doc/${DIR}-unreadable-12345/core.json`)).toBe('{bad');
  expect(disk.get(`doc/${DIR}-unreadable-12345/log-2026-10.json`)).toBe('{"sales":[]}');

  // After a restart (UI-ACC-018 step 3 / DATA-STO-013): the restored books load, no error.
  const again = new Books();
  const res = again.load();
  expect(res.kind).toBe('ok');
  if (res.kind === 'ok') expect(res.state).toEqual(fromChunks(toChunks(restored)));
  expect(again.blocked).toBe(false);
});

test('RV-F1: a restore when books were readable just replaces them', async () => {
  const first = good();
  const books = new Books();
  expect(books.load().kind).toBe('empty');
  expect(await books.save(first)).toBe(true);
  expect(books.unblock(1)).toBe(true);
  const next = addExpense(first, { category: 'rent', amount: 500, date: noon + 3 * 86400e3 * 31 }).state;
  expect(await books.save(next)).toBe(true);
  expect(onPhone()).toEqual(toChunks(next));
  expect([...disk.keys()].some((k) => k.includes('unreadable'))).toBe(false);
});

// ---------- RV-F4: sample shop never offered as a backup ----------

test('RV-F4: the Stock backup reminder never shows in the sample shop', () => {
  const now = new Date(2026, 11, 16, 10, 30).getTime();
  const sample = demoState(now);
  // Six days later the sample shop's backup (2 days before `now`) is 8 days old: due, but not offered.
  const later = now + 6 * 86400e3;
  expect(backupReminder(sample, later, false)).toBe(true);
  expect(backupReminder(sample, later, true)).toBe(false);
  // The owner's own books still get the reminder.
  expect(backupReminder(good(), later, false)).toBe(true);
});
