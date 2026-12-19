import { EXPENSE_CATEGORIES } from './money';
import { defaultSettings, emptyState, Sale, Settings, State } from './types';

/**
 * On-phone storage is split into small JSON files so that:
 *  - no single value grows past Android AsyncStorage's limits (6 MB database, ~2 MB per row),
 *  - a sale only rewrites the current month's file, not the whole history.
 *
 * Files: core.json (settings, trips, batches) and log-YYYY-MM.json
 * (that month's sales, wastes, expenses).
 */

export const CORE = 'core.json';
const LOG_RE = /^log-(\d{4})-(\d{2})\.json$/;

type Log = Pick<State, 'sales' | 'wastes' | 'expenses'>;
const LOG_KEYS = ['sales', 'wastes', 'expenses'] as const;

export const monthKey = (t: number) => {
  const d = new Date(t);
  return `log-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}.json`;
};

export function toChunks(s: State): Record<string, string> {
  const logs = new Map<string, Log>();
  for (const k of LOG_KEYS) {
    for (const item of s[k] as { date: number }[]) {
      const name = monthKey(item.date);
      const log = logs.get(name) ?? { sales: [], wastes: [], expenses: [] };
      (log[k] as { date: number }[]).push(item);
      logs.set(name, log);
    }
  }
  const out: Record<string, string> = {
    [CORE]: JSON.stringify({
      v: 2,
      settings: s.settings,
      trips: s.trips,
      batches: s.batches,
    }),
  };
  for (const [name, log] of logs) out[name] = JSON.stringify(log);
  return out;
}

/** Inverse of toChunks. Unknown file names are ignored. */
export function fromChunks(files: Record<string, string>): State | null {
  if (!files[CORE]) return null;
  const core = JSON.parse(files[CORE]);
  const s = normalizeState(core);
  const names = Object.keys(files).filter((n) => LOG_RE.test(n)).sort();
  for (const n of names) {
    const log = JSON.parse(files[n]);
    for (const k of LOG_KEYS) if (Array.isArray(log[k])) (s[k] as unknown[]).push(...log[k]);
  }
  for (const k of LOG_KEYS) (s[k] as { date: number }[]).sort((a, b) => a.date - b.date);
  // Broken records would make the stock math throw on every launch; treat them as unreadable books.
  const problem = findProblem(s);
  if (problem) throw new Error(`damaged books: ${problem}`);
  return s;
}

export const isChunkName = (n: string) => n === CORE || LOG_RE.test(n);

/**
 * Fill in anything missing (older versions, partial files) so the app never sees undefined lists.
 * Early v1.1 test builds had a credit book; its customers and repayments are dropped and any
 * credit sale is kept as a cash sale, so stock and profit history stay intact.
 */
export function normalizeState(raw: unknown): State {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<State>;
  const e = emptyState();
  const arr = <T,>(x: unknown, d: T[]): T[] => (Array.isArray(x) ? (x as T[]) : d);
  type OldSale = Omit<Sale, 'payment'> & { customerId?: unknown; payment?: string };
  const sales = arr<OldSale>(r.sales, e.sales).map((x): Sale => {
    if (!x || typeof x !== 'object' || (x.payment !== 'credit' && x.customerId === undefined)) return x as Sale;
    const { customerId: _c, ...rest } = x;
    return { ...rest, payment: x.payment === 'upi' ? 'upi' : 'cash' } as Sale;
  });
  return {
    trips: arr(r.trips, e.trips),
    batches: arr(r.batches, e.batches),
    sales,
    wastes: arr(r.wastes, e.wastes),
    expenses: arr(r.expenses, e.expenses),
    settings: normalizeSettings(r.settings),
  };
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const str = (x: unknown): x is string => typeof x === 'string';
const nonEmpty = (x: unknown): x is string => typeof x === 'string' && x.length > 0;
const optNum = (x: unknown) => x === undefined || x === null || num(x);
const optStr = (x: unknown) => x === undefined || x === null || str(x);

/** Settings of the wrong type fall back to the default, one field at a time. */
function normalizeSettings(raw: unknown): Settings {
  const d = defaultSettings();
  if (!isObj(raw)) return d;
  const shelf: Record<string, number> = {};
  if (isObj(raw.defaultShelfLife))
    for (const [k, v] of Object.entries(raw.defaultShelfLife)) if (num(v)) shelf[k] = v;
  return {
    ...raw,
    currency: str(raw.currency) ? raw.currency : d.currency,
    targetMarginPct: num(raw.targetMarginPct) ? raw.targetMarginPct : d.targetMarginPct,
    defaultShelfLife: shelf,
    language: raw.language === 'ta' ? 'ta' : 'en',
    showCost: typeof raw.showCost === 'boolean' ? raw.showCost : d.showCost,
    lastBackupAt: num(raw.lastBackupAt) ? raw.lastBackupAt : d.lastBackupAt,
  } as Settings;
}

/**
 * Check every record has the fields the stock and money math reads, with the right types.
 * Returns a short description of the first problem, or null when the books are sound.
 * (A record with a missing or mistyped field makes stockRows / reports throw or show NaN.)
 */
export function findProblem(s: State): string | null {
  for (const [i, b] of s.batches.entries())
    if (!isObj(b) || !nonEmpty(b.id) || !nonEmpty(b.variety) || !num(b.qty) || !num(b.costPerKg) ||
      !num(b.purchasedAt) || !num(b.expiresAt) || !optNum(b.rawCostPerKg) || !optNum(b.shelfLifeDays) || !optStr(b.tripId))
      return `stock batch ${i + 1}`;
  for (const [i, x] of s.sales.entries()) {
    if (!isObj(x) || !nonEmpty(x.id) || !num(x.date) || !nonEmpty(x.variety) || !num(x.qty) || !num(x.pricePerKg) ||
      !optNum(x.cleaning) || !Array.isArray(x.allocations))
      return `sale ${i + 1}`;
    for (const a of x.allocations as unknown[])
      if (!isObj(a) || !nonEmpty(a.batchId) || !num(a.qty) || !num(a.costPerKg)) return `sale ${i + 1}`;
  }
  for (const [i, w] of s.wastes.entries())
    if (!isObj(w) || !nonEmpty(w.id) || !num(w.date) || !nonEmpty(w.batchId) || !str(w.variety) || !num(w.qty) ||
      !num(w.costPerKg) || !optStr(w.reason))
      return `write-off ${i + 1}`;
  for (const [i, e] of s.expenses.entries())
    if (!isObj(e) || !nonEmpty(e.id) || !num(e.date) || !num(e.amount) || !(EXPENSE_CATEGORIES as string[]).includes(e.category as string) ||
      !optStr(e.note))
      return `expense ${i + 1}`;
  for (const [i, t] of s.trips.entries())
    if (!isObj(t) || !nonEmpty(t.id) || !num(t.date) || !num(t.extraCost) || !optStr(t.harbor)) return `trip ${i + 1}`;
  return null;
}

// ---------- Backup files ----------

export const BACKUP_APP = 'profitsh';

export const backupFileName = (now: number) => {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, '0');
  return `Profitsh-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
};

export const makeBackup = (s: State, now: number) =>
  JSON.stringify({ app: BACKUP_APP, version: 2, exportedAt: now, state: s });

export type BackupSummary = { exportedAt: number; sales: number; batches: number };

/** Parse and check a backup file's text. Accepts v2 backups and a bare v1 state object. */
export function parseBackup(text: string): { state: State; summary: BackupSummary } | { error: string; damaged?: true } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { error: 'This file is not a Profitsh backup.' };
  }
  if (!raw || typeof raw !== 'object') return { error: 'This file is not a Profitsh backup.' };
  const o = raw as Record<string, unknown>;
  const body = o.app === BACKUP_APP ? o.state : o;
  if (!body || typeof body !== 'object' || !Array.isArray((body as State).batches) || !Array.isArray((body as State).sales))
    return { error: 'This file is not a Profitsh backup.' };
  const state = normalizeState(body);
  // A file can look like a backup and still hold broken records; restoring it would crash the app.
  const problem = findProblem(state);
  if (problem) return { error: `This backup file is damaged (${problem}).`, damaged: true };
  return {
    state,
    summary: {
      exportedAt: typeof o.exportedAt === 'number' ? o.exportedAt : 0,
      sales: state.sales.length,
      batches: state.batches.length,
    },
  };
}

/** True when there is data worth protecting and no backup in the last `days` days. */
export const backupDue = (s: State, now: number, days = 7) =>
  (s.sales.length > 0 || s.batches.length > 0) && now - (s.settings.lastBackupAt || 0) > days * 24 * 3600 * 1000;

/** Show the "Back up now" reminder: backup due, and never for the sample shop (its books aren't the owner's). */
export const backupReminder = (s: State, now: number, demo: boolean) => !demo && backupDue(s, now);
