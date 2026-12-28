import type { Expense } from '../services/expenseService';
import { byCategory, inMonth, lastCountedDay, monthName, shiftMonth, sum } from './analytics';
import { formatMoney, formatMoneyShort } from './utils';

/** Something worth pointing at. `ids` are the rows that prove it, so every claim can be checked. */
export type Insight = { key: string; title: string; detail: string; ids: number[] };

const ids = (list: Expense[]) => list.flatMap((e) => (e.id === undefined ? [] : [e.id]));
const norm = (s: string) => s.trim().toLowerCase();

/** Plain arithmetic over the user's own expenses. No model call, so it is free, instant and repeatable. */
export function findInsights(all: Expense[], month: string, now = new Date()): Insight[] {
  const day = lastCountedDay(month, now);
  const cur = inMonth(all, month, day);
  const prevMonth = shiftMonth(month, -1);
  const prev = inMonth(all, prevMonth, day);
  const out: Insight[] = [];

  // 1. The category that grew most against the same days last month.
  const before = new Map(byCategory(prev).map((c) => [c.name, c.value]));
  const rise = byCategory(cur)
    .filter((c) => before.has(c.name))
    .map((c) => ({ ...c, was: before.get(c.name)!, up: c.value - before.get(c.name)! }))
    .sort((a, b) => b.up - a.up)[0];
  if (rise && rise.up >= 20 && rise.up / rise.was >= 0.15) {
    out.push({
      key: 'rise',
      title: `You’re spending more on ${rise.name.toLowerCase()}`,
      detail: `It’s ${formatMoney(rise.value)} so far this month. By this point in ${monthName(prevMonth)} it was ${formatMoney(rise.was)}, so that’s ${formatMoneyShort(rise.up)} more.`,
      ids: ids(cur.filter((e) => e.category === rise.name)),
    });
  }

  // 2. A purchase far above what this category normally costs.
  const odd = cur
    .map((e) => {
      const usual = all.filter((x) => x.category === e.category && x.id !== e.id && x.date < e.date);
      return { e, n: usual.length, avg: usual.length ? sum(usual) / usual.length : 0 };
    })
    .filter(({ e, n, avg }) => n >= 3 && e.amount >= 50 && e.amount > avg * 2.5)
    .sort((a, b) => b.e.amount - a.e.amount)[0];
  if (odd) {
    out.push({
      key: 'odd',
      title: `${odd.e.title} stands out`,
      detail: `You paid ${formatMoney(odd.e.amount)}, while your usual ${odd.e.category.toLowerCase()} purchase is closer to ${formatMoneyShort(odd.avg)}.`,
      ids: ids([odd.e]),
    });
  }

  // 3. The same charge, at about the same price, in each of the last three months.
  const monthsBack = [inMonth(all, prevMonth), inMonth(all, shiftMonth(month, -2))];
  const repeats = cur.filter((e) => !['Rent', 'Mortgage'].includes(e.category) && monthsBack.every((m) => {
    const same = m.filter((x) => norm(x.title) === norm(e.title));
    return same.length === 1 && Math.abs(same[0].amount - e.amount) <= e.amount * 0.05;
  }));
  if (repeats.length >= 2) {
    out.push({
      key: 'repeat',
      title: `${repeats.length} charges come back every month`,
      detail: `Together they add up to ${formatMoney(sum(repeats))} a month, or about ${formatMoneyShort(sum(repeats) * 12)} a year. Still using all of them?`,
      ids: ids(repeats),
    });
  }
  return out;
}
