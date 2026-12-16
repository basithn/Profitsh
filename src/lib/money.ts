import { round2, saleTotal, uid } from './logic';
import { Customer, Expense, ExpenseCategory, Payment, State } from './types';

// ---------- Credit book (udhaar / kadan) ----------

export type CreditEntry = {
  id: string;
  date: number;
  kind: 'sale' | 'payment';
  amount: number; // sale total or payment received
  note: string; // "Seer 2 kg" or "cash" / "upi"
};

export type CustomerBalance = Customer & {
  given: number; // total credit sales
  paid: number; // total paid back
  balance: number; // still owed
  lastDate: number; // last credit sale or payment
};

export function addCustomer(s: State, name: string, now: number, phone?: string): { state: State; id: string } {
  const clean = name.trim().replace(/\s+/g, ' ');
  const existing = (s.customers ?? []).find((c) => c.name.toLowerCase() === clean.toLowerCase());
  if (existing) return { state: s, id: existing.id };
  const c: Customer = { id: uid(), name: clean, createdAt: now, ...(phone?.trim() ? { phone: phone.trim() } : {}) };
  return { state: { ...s, customers: [...(s.customers ?? []), c] }, id: c.id };
}

export function customerBalances(s: State): CustomerBalance[] {
  return (s.customers ?? [])
    .map((c) => {
      const sales = s.sales.filter((x) => x.payment === 'credit' && x.customerId === c.id);
      const pays = (s.payments ?? []).filter((p) => p.customerId === c.id);
      const given = round2(sales.reduce((a, x) => a + saleTotal(x), 0));
      const paid = round2(pays.reduce((a, p) => a + p.amount, 0));
      const lastDate = Math.max(c.createdAt, ...sales.map((x) => x.date), ...pays.map((p) => p.date));
      return { ...c, given, paid, balance: round2(given - paid), lastDate };
    })
    .sort((a, b) => b.balance - a.balance || b.lastDate - a.lastDate);
}

export const totalOutstanding = (s: State) =>
  round2(customerBalances(s).reduce((a, c) => a + Math.max(0, c.balance), 0));

export function creditHistory(s: State, customerId: string): CreditEntry[] {
  const sales: CreditEntry[] = s.sales
    .filter((x) => x.payment === 'credit' && x.customerId === customerId)
    .map((x) => ({ id: x.id, date: x.date, kind: 'sale', amount: saleTotal(x), note: `${x.variety} ${x.qty} kg` }));
  const pays: CreditEntry[] = (s.payments ?? [])
    .filter((p) => p.customerId === customerId)
    .map((p) => ({ id: p.id, date: p.date, kind: 'payment', amount: p.amount, note: p.mode }));
  return [...sales, ...pays].sort((a, b) => b.date - a.date);
}

export function addPayment(
  s: State,
  p: { customerId: string; amount: number; mode: 'cash' | 'upi'; date: number },
): { state: State; error?: string } {
  if (!(s.customers ?? []).some((c) => c.id === p.customerId)) return { state: s, error: 'Unknown customer' };
  if (!(p.amount > 0)) return { state: s, error: 'Enter the amount received' };
  const pay: Payment = { id: uid(), ...p, amount: round2(p.amount) };
  return { state: { ...s, payments: [...(s.payments ?? []), pay] } };
}

export const deletePayment = (s: State, id: string): State => ({
  ...s,
  payments: (s.payments ?? []).filter((p) => p.id !== id),
});

/** A customer can only be removed when nothing is owed, so no money disappears from the books. */
export function deleteCustomer(s: State, id: string): { state: State; error?: string } {
  const c = customerBalances(s).find((x) => x.id === id);
  if (!c) return { state: s };
  if (Math.abs(c.balance) > 0.009) return { state: s, error: 'Settle the balance first' };
  return {
    state: {
      ...s,
      customers: s.customers.filter((x) => x.id !== id),
      payments: (s.payments ?? []).filter((p) => p.customerId !== id),
      // Keep the sales (they are part of the profit history) but detach them from the customer.
      sales: s.sales.map((x) => (x.customerId === id ? { ...x, payment: 'cash' as const, customerId: undefined } : x)),
    },
  };
}

// ---------- Shop expenses ----------

export const EXPENSE_CATEGORIES: ExpenseCategory[] = ['ice', 'covers', 'wages', 'rent', 'power', 'other'];

export function addExpense(
  s: State,
  p: { category: ExpenseCategory; amount: number; date: number; note?: string },
): { state: State; error?: string } {
  if (!(p.amount > 0)) return { state: s, error: 'Enter the amount' };
  const e: Expense = {
    id: uid(),
    date: p.date,
    category: p.category,
    amount: round2(p.amount),
    ...(p.note?.trim() ? { note: p.note.trim() } : {}),
  };
  return { state: { ...s, expenses: [...(s.expenses ?? []), e] } };
}

export const deleteExpense = (s: State, id: string): State => ({
  ...s,
  expenses: (s.expenses ?? []).filter((e) => e.id !== id),
});

// ---------- Formatting ----------

/** Indian digit grouping (12,34,567), whole rupees. Independent of the phone's Intl support. */
export function fmtMoney(n: number, cur = '₹'): string {
  const neg = n < 0;
  const whole = Math.round(Math.abs(n)).toString();
  const last3 = whole.slice(-3);
  const rest = whole.slice(0, -3);
  const grouped = rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3 : last3;
  return `${neg ? '-' : ''}${cur}${grouped}`;
}
