import { describe, expect, it } from 'vitest';
import { addMoney, roundMoney, sumMoney, toCents } from './money';
import { byCategory, monthNet, pace, sum } from './analytics';
import type { Expense } from '@/features/expenses/expenseService';

const row = (amount: number, extra: Partial<Expense> = {}): Expense =>
  ({ id: Math.random(), title: 'x', amount, category: 'Food', date: '2026-03-05', ...extra });

describe('money in cents', () => {
  it('adds the way a bank does', () => {
    expect(0.1 + 0.2).not.toBe(0.3); // why this file exists
    expect(addMoney(0.1, 0.2)).toBe(0.3);
    expect(sumMoney(Array(10).fill(0.1), (n) => n)).toBe(1);
  });

  it('rounds half up to the cent, ignoring float noise', () => {
    expect(toCents(1.005)).toBe(101);
    expect(roundMoney(12.345)).toBe(12.35);
    expect(roundMoney(19.99)).toBe(19.99);
    expect(toCents(Number.NaN)).toBe(0);
  });

  it('keeps the overview totals exact', () => {
    const rows = [row(0.1), row(0.2), row(0.05, { kind: 'REFUND' }), row(1000.1, { kind: 'INCOME', category: 'Paycheck' })];
    expect(sum(rows)).toBe(0.25);
    expect(byCategory(rows)).toEqual([{ name: 'Food', value: 0.25 }]);
    expect(monthNet(rows, '2026-03')).toEqual({ moneyIn: 1000.1, spent: 0.25, net: 999.85 });
    const day5 = pace(Array(3).fill(0).map(() => row(0.1)), '2026-03', new Date(2026, 2, 31))[4];
    expect(day5.current).toBe(0.3);
  });
});
