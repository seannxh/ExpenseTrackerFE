import { describe, expect, it } from 'vitest';
import { loanToday, monthsSince } from './loan';

describe('loanToday', () => {
  const today = new Date(2026, 11, 15); // Dec 2026

  it('works out a 30-year mortgage five years in', () => {
    const r = loanToday({ original: 300000, ratePercent: 6, termYears: 30, start: '2021-12' }, today)!;
    expect(r.monthlyPayment).toBeCloseTo(1798.65, 1);
    expect(r.paymentsLeft).toBe(300);
    expect(r.balance).toBeGreaterThan(278000);
    expect(r.balance).toBeLessThan(280000);
  });

  it('handles a 0% loan and a finished one', () => {
    expect(loanToday({ original: 12000, ratePercent: 0, termYears: 1, start: '2026-06' }, today)).toEqual({ monthlyPayment: 1000, paymentsLeft: 6, balance: 6000 });
    expect(loanToday({ original: 12000, ratePercent: 5, termYears: 1, start: '2020-01' }, today)!.paymentsLeft).toBe(0);
  });

  it('counts months from the start month', () => {
    expect(monthsSince('2026-01', today)).toBe(11);
    expect(monthsSince('2030-01', today)).toBe(0);
  });
});
