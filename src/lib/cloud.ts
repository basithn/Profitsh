import { allocCost, payModeOf, round2, round3, saleTotal, stockRows } from './logic';
import { ExpenseCategory, State } from './types';

/**
 * Cloud copy (Firebase Realtime Database). Pure helpers only: no Firebase or React imports.
 *
 * The phone's files stay the source of truth. The cloud copy is one-way (phone -> cloud), so the
 * owner can look at the books in the Firebase console. Nothing is ever read back into the app.
 *
 * Layout under shops/{uid}/ (uid = the phone's anonymous Firebase user):
 *   meta                     app version, phone, last sync time
 *   settings                 shop settings
 *   stockNow                 what is in the cold room right now, by fish
 *   days/{YYYY-MM-DD}        that day's close: sales, cost, profit, cash, UPI, expenses
 *   trips/{YYYY-MM-DD}/{id}      harbor trips
 *   batches/{YYYY-MM-DD}/{id}    fish bought (one line per fish per trip)
 *   sales/{YYYY-MM-DD}/{id}
 *   wastes/{YYYY-MM-DD}/{id}
 *   expenses/{YYYY-MM-DD}/{id}
 * Dates are the phone's local day.
 */

export type CloudConfig = {
  apiKey: string;
  databaseURL: string;
  projectId: string;
  authDomain: string;
  appId?: string;
};

type Env = Record<string, string | undefined>;

/** Build-time config. Returns null (sync off) unless the three required values are all set. */
export function readCloudConfig(env: Env): CloudConfig | null {
  const v = (k: string) => (env[k] ?? '').trim();
  const apiKey = v('apiKey');
  const databaseURL = v('databaseURL').replace(/\/+$/, '');
  const projectId = v('projectId');
  if (!apiKey || !projectId || !/^https:\/\/\S+$/.test(databaseURL)) return null;
  return {
    apiKey,
    databaseURL,
    projectId,
    authDomain: v('authDomain') || `${projectId}.firebaseapp.com`,
    appId: v('appId') || undefined,
  };
}

/** Phone-local day, e.g. 2026-12-17. */
export const dayKey = (t: number) => {
  const d = new Date(t);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/** Firebase keys can't contain . $ # [ ] / or control characters. */
export const safeKey = (k: string) => {
  const s = String(k).replace(/[.$#[\]/\u0000-\u001f\u007f]/g, '_');
  return s.length ? s : '_';
};

/** Drop undefined / NaN / functions so Firebase accepts the value. */
const clean = <T,>(v: T): unknown => JSON.parse(JSON.stringify(v));

export type DaySummary = {
  sales: number; // fish + cleaning, what customers paid
  fishSales: number;
  cleaning: number;
  cost: number; // landed cost of fish sold
  grossProfit: number; // fishSales - cost
  wasteCost: number;
  expenses: number;
  expensesBy: Partial<Record<ExpenseCategory, number>>;
  netProfit: number; // sales - cost - waste - expenses (same as Accounts > Day)
  cash: number;
  upi: number;
  cashInDrawer: number; // cash - expenses
  kgSold: number;
  kgWasted: number;
  bills: number;
  kgBought: number;
  boughtValue: number; // at landed cost
};

const emptyDay = (): DaySummary => ({
  sales: 0,
  fishSales: 0,
  cleaning: 0,
  cost: 0,
  grossProfit: 0,
  wasteCost: 0,
  expenses: 0,
  expensesBy: {},
  netProfit: 0,
  cash: 0,
  upi: 0,
  cashInDrawer: 0,
  kgSold: 0,
  kgWasted: 0,
  bills: 0,
  kgBought: 0,
  boughtValue: 0,
});

/** One summary per local day that has any activity. Same figures as Accounts > Day. */
export function daySummaries(s: State): Record<string, DaySummary> {
  const days: Record<string, DaySummary> = {};
  const get = (t: number) => (days[dayKey(t)] ??= emptyDay());
  for (const x of s.sales) {
    const d = get(x.date);
    d.fishSales += x.qty * x.pricePerKg;
    d.cleaning += x.cleaning ?? 0;
    d.cost += allocCost(x.allocations);
    d.kgSold += x.qty;
    d.bills += 1;
    if (payModeOf(x) === 'upi') d.upi += saleTotal(x);
    else d.cash += saleTotal(x);
  }
  for (const w of s.wastes) {
    const d = get(w.date);
    d.wasteCost += w.qty * w.costPerKg;
    d.kgWasted += w.qty;
  }
  for (const e of s.expenses) {
    const d = get(e.date);
    d.expenses += e.amount;
    d.expensesBy[e.category] = (d.expensesBy[e.category] ?? 0) + e.amount;
  }
  for (const b of s.batches) {
    const d = get(b.purchasedAt);
    d.kgBought += b.qty;
    d.boughtValue += b.qty * b.costPerKg;
  }
  for (const d of Object.values(days)) {
    d.fishSales = round2(d.fishSales);
    d.cleaning = round2(d.cleaning);
    d.sales = round2(d.fishSales + d.cleaning);
    d.cost = round2(d.cost);
    d.grossProfit = round2(d.fishSales - d.cost);
    d.wasteCost = round2(d.wasteCost);
    d.expenses = round2(d.expenses);
    for (const k of Object.keys(d.expensesBy) as ExpenseCategory[]) d.expensesBy[k] = round2(d.expensesBy[k] ?? 0);
    d.netProfit = round2(d.sales - d.cost - d.wasteCost - d.expenses);
    d.cash = round2(d.cash);
    d.upi = round2(d.upi);
    d.cashInDrawer = round2(d.cash - d.expenses);
    d.kgSold = round3(d.kgSold);
    d.kgWasted = round3(d.kgWasted);
    d.kgBought = round3(d.kgBought);
    d.boughtValue = round2(d.boughtValue);
  }
  return days;
}

/**
 * Everything to keep in the cloud, as path (relative to shops/{uid}) -> value.
 * Each record is one path, so a new sale uploads one small value, not the whole book.
 */
export function cloudPaths(s: State): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const { defaultShelfLife, ...rest } = s.settings;
  out.settings = clean({
    ...rest,
    // Fish names are user-typed and may hold characters Firebase keys can't, so this goes as a list.
    defaultShelfLife: Object.entries(defaultShelfLife).map(([variety, days]) => ({ variety, days })),
  });
  out.stockNow = clean(
    stockRows(s).map((r) => ({
      variety: r.variety,
      kg: r.qty,
      value: r.value,
      avgCostPerKg: r.avgCost,
      nextExpiry: r.nextExpiry,
      nextExpiryDay: r.nextExpiry === null ? null : dayKey(r.nextExpiry),
    })),
  );
  for (const [day, sum] of Object.entries(daySummaries(s))) out[`days/${day}`] = clean(sum);
  const put = (kind: string, id: string, when: number, value: unknown) => {
    out[`${kind}/${dayKey(when)}/${safeKey(id)}`] = clean(value);
  };
  for (const x of s.trips) put('trips', x.id, x.date, x);
  for (const x of s.batches) put('batches', x.id, x.purchasedAt, x);
  for (const x of s.sales) put('sales', x.id, x.date, x);
  for (const x of s.wastes) put('wastes', x.id, x.date, x);
  for (const x of s.expenses) put('expenses', x.id, x.date, x);
  return out;
}

/** Short stable fingerprint of a value (cyrb53), so the phone remembers what the cloud has without keeping a copy. */
export function fingerprint(v: unknown): string {
  const str = JSON.stringify(v) ?? 'null';
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export type Change = { path: string; value: unknown; print: string | null };

/** What to send: new or changed paths with their value, and removed paths as null. */
export function diffPaths(sent: Record<string, string>, next: Record<string, unknown>): Change[] {
  const out: Change[] = [];
  for (const [path, value] of Object.entries(next)) {
    const print = fingerprint(value);
    if (sent[path] !== print) out.push({ path, value, print });
  }
  for (const path of Object.keys(sent)) if (!(path in next)) out.push({ path, value: null, print: null });
  return out;
}

/** Split changes into Firebase multi-path updates of bounded size. */
export function batchChanges(changes: Change[], maxPaths = 300, maxChars = 500_000): Change[][] {
  const out: Change[][] = [];
  let cur: Change[] = [];
  let size = 0;
  for (const c of changes) {
    const n = c.path.length + (JSON.stringify(c.value)?.length ?? 4);
    if (cur.length && (cur.length >= maxPaths || size + n > maxChars)) {
      out.push(cur);
      cur = [];
      size = 0;
    }
    cur.push(c);
    size += n;
  }
  if (cur.length) out.push(cur);
  return out;
}

/** Record what the cloud now holds after a batch was accepted. */
export function applySent(sent: Record<string, string>, batch: Change[]): Record<string, string> {
  const next = { ...sent };
  for (const c of batch) {
    if (c.print === null) delete next[c.path];
    else next[c.path] = c.print;
  }
  return next;
}
