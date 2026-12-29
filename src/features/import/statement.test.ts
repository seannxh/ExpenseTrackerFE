import { describe, expect, it } from 'vitest';
import { guessCategory, isTransfer, parseAmount, readStatement } from './statement';

describe('readStatement', () => {
  it('reads quoted fields and negative purchases', () => {
    const s = readStatement('Transaction Date,Post Date,Description,Amount\n12/22/2026,12/23/2026,"JOE\'S, INC","-1,234.50"');
    expect(s.rows).toEqual([{ date: '2026-12-22', title: "JOE'S, INC", amount: -1234.5 }]);
    expect(s.spendingIsNegative).toBe(true);
  });
  it('recognises cards that list purchases as positive', () => {
    expect(readStatement('Date,Description,Amount\n12/01/2026,A,10.00\n12/02/2026,B,5\n12/03/2026,AUTOPAY,-15.00').spendingIsNegative).toBe(false);
  });
  it('skips a preamble and combines debit and credit columns', () => {
    const s = readStatement('Account: 123\n\nDate,Description,Debit,Credit,Balance\n2026-12-01,Rent,900.00,,100\n2026-12-02,Pay,,2000.00,2100');
    expect(s.rows.map((r) => r.amount)).toEqual([-900, 2000]);
  });
  it('reads semicolons, day-first dates and decimal commas', () => {
    const s = readStatement('\uFEFFDate;Payee;Amount\r\n25/12/2026;Café;"-1.234,56"\r\n03/12/2026;X;-2,00\r\n');
    expect(s.rows.map((r) => [r.date, r.amount])).toEqual([['2026-12-25', -1234.56], ['2026-12-03', -2]]);
  });
  it('works without a header row', () => {
    expect(readStatement('"12/22/2026","-41.02","*","","SHELL OIL 5521"').rows[0]).toEqual({ date: '2026-12-22', title: 'SHELL OIL 5521', amount: -41.02 });
  });
  it('counts lines it cannot read and rejects files that are not statements', () => {
    expect(readStatement('Date,Description,Amount\n02/30/2026,Bad,-1\n12/30/2026,Ok,-1').unreadable).toBe(1);
    expect(() => readStatement('hello\nworld')).toThrow();
    expect(() => readStatement('')).toThrow();
  });
});

it('parses the ways banks write amounts', () => {
  expect(parseAmount('($12.30)')).toBe(-12.3);
  expect(parseAmount('$1,000')).toBe(1000);
  expect(parseAmount('n/a')).toBeNull();
});

it('prefers the category the user chose before, and spots card payments', () => {
  expect(guessCategory('Shell Oil', new Map([['shell oil', 'Travel']]))).toBe('Travel');
  expect(guessCategory('SHELL OIL', new Map())).toBe('Gas');
  expect(isTransfer('PAYMENT THANK YOU')).toBe(true);
  expect(isTransfer('CORNER MARKET')).toBe(false);
});

describe('parseAmount with odd signs', () => {
  it('keeps the sign of a typographic minus, DR and CR, and refuses letters inside a number', () => {
    expect(parseAmount('\u221212.50')).toBe(-12.5);
    expect(parseAmount('\u201312.50')).toBe(-12.5);
    expect(parseAmount('10.00 DR')).toBe(-10);
    expect(parseAmount('10.00 CR')).toBe(10);
    expect(parseAmount('1e5')).toBeNull();
    expect(parseAmount('USD 10')).toBe(10);
  });
});
