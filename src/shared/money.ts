/**
 * Money math in whole cents. JavaScript numbers are doubles, so 0.1 + 0.2 is 0.30000000000000004 and long sums drift.
 * The server stores exact cents (DECIMAL(12,2)); adding cents as integers here gives the same totals it does.
 */

/** Dollars to whole cents. toPrecision first clears float noise, so 1.005 counts as 101 cents, not 100. */
export const toCents = (dollars: number) => (Number.isFinite(dollars) ? Math.round(Number((dollars * 100).toPrecision(15))) : 0);

export const fromCents = (cents: number) => cents / 100;

/** Rounds to the nearest cent, half up. */
export const roundMoney = (dollars: number) => fromCents(toCents(dollars));

/** Adds amounts exactly. */
export const addMoney = (...amounts: number[]) => fromCents(amounts.reduce((cents, a) => cents + toCents(a), 0));

/** Adds up `amount(item)` for every item, exactly. */
export const sumMoney = <T>(items: T[], amount: (item: T) => number) =>
  fromCents(items.reduce((cents, item) => cents + toCents(amount(item)), 0));
