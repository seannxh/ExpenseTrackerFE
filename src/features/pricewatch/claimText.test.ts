import { describe, expect, it } from 'vitest';
import { claimLine, daysUntil } from './claimText';
import type { WatchedItem } from './watchService';

const today = new Date(2026, 11, 28); // Mon, Dec 28
const item = (over: Partial<WatchedItem>): WatchedItem => ({
  id: 1, expenseId: null, name: 'AirPods Pro', store: 'Target', pricePaid: 199.99, purchasedOn: '2026-12-25',
  returnBy: '2027-01-24', priceAdjustBy: '2027-01-08', lowestSeenPrice: null, claimBy: '2027-01-08',
  claimHow: 'PRICE_ADJUST', savings: 0, claimable: false, ...over,
});

describe('daysUntil', () => {
  it('counts whole local days', () => {
    expect(daysUntil('2026-12-28', today)).toBe(0);
    expect(daysUntil('2026-12-29', today)).toBe(1);
    expect(daysUntil('2027-01-08', today)).toBe(11);
  });
});

describe('claimLine', () => {
  it('says how much to ask for, and by when', () => {
    expect(claimLine(item({ lowestSeenPrice: 149.99, savings: 50, claimable: true }), today))
      .toBe('Ask Target for $50.00 back by Fri, Jan 8.');
  });

  it('says to return and rebuy at stores that don’t adjust prices', () => {
    expect(claimLine(item({ store: 'Walmart', priceAdjustBy: null, claimHow: 'RETURN', claimBy: '2026-12-29', savings: 20, claimable: true }), today))
      .toBe('Return it to Walmart and buy it again tomorrow to save $20.00.');
  });

  it('shows the open window when there is no drop yet', () => {
    expect(claimLine(item({}), today)).toBe('Target refunds a lower price until Fri, Jan 8.');
    expect(claimLine(item({ claimHow: 'RETURN', claimBy: '2026-12-28' }), today)).toBe('Target takes it back until today.');
  });

  it('explains a closed or unknown window', () => {
    expect(claimLine(item({ claimHow: 'CLOSED', claimBy: null }), today)).toBe('The store’s refund window has closed.');
    expect(claimLine(item({ claimHow: 'CLOSED', claimBy: null, returnBy: null, priceAdjustBy: null }), today))
      .toBe('Add the store’s return date to get reminders.');
  });
});
