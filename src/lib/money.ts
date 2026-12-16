import { round2, uid } from './logic';
import { Expense, ExpenseCategory, State } from './types';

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
