import { expect, it } from 'vitest';
import { byCategory, sum, sumIncome } from './analytics';

const row = (amount: number, category: string, kind?: 'EXPENSE' | 'REFUND' | 'INCOME') => ({ title: 'x', date: '2026-12-01', amount, category, kind });

it('counts refunds against spending, in the category they were bought in', () => {
  const list = [row(120, 'Clothing'), row(40, 'Groceries'), row(120, 'Clothing', 'REFUND'), row(10, 'Groceries', 'EXPENSE')];
  expect(sum(list)).toBe(50);
  expect(byCategory(list)).toEqual([{ name: 'Groceries', value: 50 }, { name: 'Clothing', value: 0 }]);
});

it('treats rows saved before refunds existed as expenses', () => {
  expect(sum([row(25, 'Food')])).toBe(25);
});

it('keeps income out of spending and adds it up on its own', () => {
  const list = [row(40, 'Groceries'), row(2000, 'Paycheck', 'INCOME'), row(15, 'Interest', 'INCOME')];
  expect(sum(list)).toBe(40);
  expect(sumIncome(list)).toBe(2015);
  expect(byCategory(list)).toEqual([{ name: 'Groceries', value: 40 }]);
});
