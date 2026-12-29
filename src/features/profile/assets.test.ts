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

import { countdownText, pickDeals } from './goalText';

describe('pickDeals', () => {
  it('puts deals that match a goal first', () => {
    const deal = (id: number, title: string) => ({ id, title, category: 'Electronics', store: 'Best Buy' }) as never;
    const goal = { title: 'New laptop' } as never;
    expect(pickDeals([deal(1, 'TV sale'), deal(2, 'Laptop $200 off')], [goal])[0]).toMatchObject({ id: 2 });
  });
});

describe('countdownText', () => {
  it('cheers on and gives the days', () => {
    expect(countdownText({ percent: 40, daysToGo: 120, achievedAt: null } as never)).toContain('120 days');
    expect(countdownText({ percent: 100, daysToGo: null, achievedAt: 'x' } as never)).toContain('You did it');
  });
});
