import { describe, expect, it } from 'vitest';
import { netWorthOf, payoffText } from './assets';

describe('netWorthOf', () => {
  it('takes loans and debts off what you own', () => {
    expect(netWorthOf([
      { type: 'HOME', value: 320000, loanBalance: 250000 },
      { type: 'RETIREMENT', value: 12000.5 },
      { type: 'CREDIT_CARD', value: 1500.25 },
    ])).toBeCloseTo(80500.25);
  });
});

describe('payoffText', () => {
  it('reads payments left as years and months', () => {
    expect(payoffText(312)).toBe('26 years');
    expect(payoffText(13)).toBe('1 year 1 month');
    expect(payoffText(0)).toBe('Paid off');
  });
});
