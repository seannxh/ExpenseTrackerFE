import type { Expense } from '@/features/expenses/expenseService';
import { isRefund } from '@/features/expenses/entryKind';
import type { Budget } from '@/features/expenses/moneyService';
import { byCategory, daysIn, inMonth, lastCountedDay, monthName, shiftMonth, sum } from '@/shared/analytics';
import { formatMoney, formatMoneyShort, toISODate } from '@/shared/utils';

/** Something worth pointing at. `ids` are the rows that prove it, so every claim can be checked. */
export type Insight = { key: string; title: string; detail: string; ids: number[] };

const ids = (list: Expense[]) => list.flatMap((e) => (e.id === undefined ? [] : [e.id]));
const norm = (s: string) => s.trim().toLowerCase();

/** The last seven days against a usual week. Rent and mortgage are left out: one payment would drown everything else. */
export function weeklyCheckIn(all: Expense[], now = new Date()): Insight | null {
  const day = (back: number) => toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - back));
  const between = (from: number, to: number) => all.filter((e) => {
    const d = e.date.slice(0, 10);
    return d >= day(from) && d <= day(to) && !['Rent', 'Mortgage'].includes(e.category);
  });
  const week = between(6, 0);
  const earlier = between(34, 7); // the four weeks before
  if (!week.length) return null;
  const total = sum(week);
  // Without a full month behind it, "a usual week" would be made up.
  const usual = all.some((e) => e.date.slice(0, 10) <= day(34)) ? sum(earlier) / 4 : 0;
  const diff = total - usual;
  const top = byCategory(week)[0];
  const compare = !usual ? '' : Math.abs(diff) < usual * 0.1 ? ' That’s about a normal week for you.'
    : ` That’s ${formatMoneyShort(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than you usually spend in a week.`;
  return {
    key: 'week',
    title: `You spent ${formatMoneyShort(total)} in the last 7 days`,
    detail: `Most of it went to ${top.name.toLowerCase()} (${formatMoney(top.value)}).${compare} Rent and mortgage aren’t counted.`,
    ids: ids(week),
  };
}

export type BudgetStatus = { category: string; level: 0 | 80 | 100; text: string; detail: string; ids: number[] };

/** Where each budget stands this month. `level` is the last threshold crossed. */
export function budgetStatus(all: Expense[], budgets: Budget[], month: string, now = new Date()): BudgetStatus[] {
  const rows = inMonth(all, month, lastCountedDay(month, now));
  const days = daysIn(month) - lastCountedDay(month, now);
  return budgets.map((b) => {
    const mine = rows.filter((e) => e.category === b.category);
    const used = sum(mine);
    const level = used > b.amount ? 100 : used >= b.amount * 0.8 ? 80 : 0;
    const name = b.category.toLowerCase();
    return {
      category: b.category, level, ids: ids(mine),
      detail: `You’ve spent ${formatMoney(used)} of ${formatMoney(b.amount)}, with ${days === 0 ? 'today the last day of the month' : `${days} day${days === 1 ? '' : 's'} to go after today`}.`,
      text: level === 100 ? `You’re ${formatMoney(used - b.amount)} over your ${name} budget` : `You have ${formatMoney(b.amount - used)} left for ${name} this month`,
    };
  });
}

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

  // 2. A purchase far above what this category normally costs. Refunds are not purchases.
  const purchases = all.filter((e) => !isRefund(e));
  const odd = cur
    .filter((e) => !isRefund(e))
    .map((e) => {
      const usual = purchases.filter((x) => x.category === e.category && x.id !== e.id && x.date < e.date);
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
  const monthsBack = [inMonth(purchases, prevMonth), inMonth(purchases, shiftMonth(month, -2))];
  const repeats = cur.filter((e) => !isRefund(e) && !['Rent', 'Mortgage'].includes(e.category) && monthsBack.every((m) => {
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
