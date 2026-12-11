import type { Account, Transaction } from '../types';
import { monthLabel, shiftMonth } from './format';

/** Current balance of each account: opening balance + income - expense ± transfers. */
export function accountBalances(accounts: Account[], txs: Transaction[]): Map<number, number> {
  const balances = new Map<number, number>();
  for (const a of accounts) balances.set(a.id, a.opening_balance);
  const add = (id: number | null, delta: number) => {
    if (id != null && balances.has(id)) balances.set(id, balances.get(id)! + delta);
  };
  for (const t of txs) {
    if (t.type === 'income') add(t.account_id, t.amount);
    else if (t.type === 'expense') add(t.account_id, -t.amount);
    else {
      add(t.account_id, -t.amount);
      add(t.to_account_id, t.amount);
    }
  }
  return balances;
}

export function inMonth(t: Transaction, month: string): boolean {
  return t.date.startsWith(month);
}

export function monthTotals(txs: Transaction[], month: string) {
  let income = 0;
  let expense = 0;
  for (const t of txs) {
    if (!inMonth(t, month)) continue;
    if (t.type === 'income') income += t.amount;
    else if (t.type === 'expense') expense += t.amount;
  }
  return { income, expense, net: income - expense };
}

/** Expense total per category for a month. */
export function spendByCategory(txs: Transaction[], month: string): Map<number, number> {
  const map = new Map<number, number>();
  for (const t of txs) {
    if (t.type !== 'expense' || t.category_id == null || !inMonth(t, month)) continue;
    map.set(t.category_id, (map.get(t.category_id) ?? 0) + t.amount);
  }
  return map;
}

/** Income and expense for the n months ending at endMonth (oldest first). */
export function monthlyTrend(txs: Transaction[], endMonth: string, n = 6) {
  const months = Array.from({ length: n }, (_, i) => shiftMonth(endMonth, i - (n - 1)));
  return months.map((key) => ({ key, label: monthLabel(key, true), ...monthTotals(txs, key) }));
}
