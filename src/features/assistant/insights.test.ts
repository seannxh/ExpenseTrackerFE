import { expect, it } from 'vitest';
import { budgetStatus, weeklyCheckIn } from './insights';

const now = new Date(2026, 11, 28);
const row = (id: number, date: string, amount: number, category = 'Groceries') => ({ id, title: `e${id}`, date, amount, category });

it('compares the last seven days with a usual week, without rent', () => {
  const week = weeklyCheckIn([row(1, '2026-11-01', 5), row(2, '2026-12-01', 100), row(3, '2026-12-21', 100), row(4, '2026-12-22', 80), row(5, '2026-12-28', 40), row(6, '2026-12-28', 900, 'Rent')], now)!;
  expect(week.ids).toEqual([4, 5]);
  expect(week.detail).toContain('$70 more');
});

it('makes no comparison for a new account, and says nothing without spending', () => {
  expect(weeklyCheckIn([row(1, '2026-12-27', 10)], now)!.detail).not.toContain('usually');
  expect(weeklyCheckIn([], now)).toBeNull();
});

it('raises a budget level at 80% and only when over the limit', () => {
  const level = (amount: number) => budgetStatus([row(1, '2026-12-05', amount)], [{ category: 'Groceries', amount: 100 }], '2026-12', now)[0].level;
  expect([79, 80, 100, 100.01].map(level)).toEqual([0, 80, 80, 100]);
});

it('takes a refund off the budget it was bought under', () => {
  const refund = { ...row(2, '2026-12-09', 60), kind: 'REFUND' as const };
  const [status] = budgetStatus([row(1, '2026-12-05', 110), refund], [{ category: 'Groceries', amount: 100 }], '2026-12', now);
  expect(status.level).toBe(0);
});
