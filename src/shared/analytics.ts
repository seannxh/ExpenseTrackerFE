import type { Expense } from '@/features/expenses/expenseService';
import { isIncome, signedAmount } from '@/features/expenses/entryKind';
import { categoryMeta, FAMILIES, toISODate, type Family } from './utils';
import { addMoney, fromCents, sumMoney, toCents } from './money';

/** Net spending: refunds count against it and income is left out. */
export const sum = (list: Expense[]) => sumMoney(list, signedAmount);

/** Money received. */
export const sumIncome = (list: Expense[]) => sumMoney(list, (e) => (isIncome(e) ? e.amount : 0));

export type CategoryTotal = { name: string; value: number };

export const byCategory = (list: Expense[]): CategoryTotal[] => {
  const acc = new Map<string, number>();
  for (const e of list.filter((x) => !isIncome(x))) acc.set(e.category || 'Other', addMoney(acc.get(e.category || 'Other') ?? 0, signedAmount(e)));
  return [...acc.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
};

/** Totals per kind of spending, always in the same order so colours never swap places. */
export const byFamily = (list: Expense[]): { family: Family; value: number }[] =>
  (Object.keys(FAMILIES) as Family[])
    .map((family) => ({ family, value: sum(list.filter((e) => categoryMeta(e.category).family === family)) }))
    .filter((f) => f.value > 0);

/* ---------- Months. A month is a 'yyyy-MM' key so it compares and sorts as text. ---------- */
export const monthKey = (d: Date) => toISODate(d).slice(0, 7);
export const shiftMonth = (key: string, by: number) => {
  const [y, m] = key.split('-').map(Number);
  return monthKey(new Date(y, m - 1 + by, 1));
};
export const daysIn = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m, 0).getDate();
};
export const monthName = (key: string, month: 'long' | 'short' = 'long') => {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month });
};
export const inMonth = (list: Expense[], key: string, throughDay = 31) =>
  list.filter((e) => e.date.slice(0, 7) === key && Number(e.date.slice(8, 10)) <= throughDay);

export type MonthNet = { moneyIn: number; spent: number; net: number };

/** What a month did to the user's savings: money received minus net spending. Refunds are already off spending. */
export const monthNet = (list: Expense[], key: string, throughDay = 31): MonthNet => {
  const rows = inMonth(list, key, throughDay);
  const moneyIn = sumIncome(rows);
  const spent = sum(rows);
  return { moneyIn, spent, net: addMoney(moneyIn, -spent) };
};

/** Last day to count in a month: today for the current month, the end for past ones. */
export const lastCountedDay = (key: string, now = new Date()) => (key === monthKey(now) ? now.getDate() : daysIn(key));

export type PacePoint = { day: number; current: number | null; previous: number | null };

/** Running totals by day for a month and the month before it. */
export function pace(list: Expense[], key: string, now = new Date()): PacePoint[] {
  const prevKey = shiftMonth(key, -1);
  const cutoff = lastCountedDay(key, now);
  const perDay = (k: string) => {
    const t = new Array<number>(32).fill(0);
    for (const e of inMonth(list, k)) t[Number(e.date.slice(8, 10))] += toCents(signedAmount(e));
    return t; // cents
  };
  const cur = perDay(key);
  const prev = perDay(prevKey);
  const prevDays = daysIn(prevKey);
  let c = 0;
  let p = 0;
  return Array.from({ length: Math.max(daysIn(key), prevDays) }, (_, i) => {
    const day = i + 1;
    c += cur[day];
    p += prev[day];
    return { day, current: day <= cutoff ? fromCents(c) : null, previous: day <= prevDays ? fromCents(p) : null };
  });
}
