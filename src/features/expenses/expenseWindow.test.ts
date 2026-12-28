import { describe, expect, it } from 'vitest';
import type { Expense } from './expenseService';
import { fetchAllPages, firstLoadFrom, lastDayOf, mergeById, type ListOrPage } from './expenseWindow';

const row = (id: number, date: string): Expense => ({ id, date, title: `#${id}`, amount: 1, category: 'Other' });

describe('fetchAllPages', () => {
  it('follows the pages until the last one', async () => {
    const pages: ListOrPage[] = [
      { content: [row(3, '2026-12-03'), row(2, '2026-12-02')], last: false, totalElements: 3 },
      { content: [row(1, '2026-12-01')], last: true, totalElements: 3 },
    ];
    const asked: number[] = [];
    const rows = await fetchAllPages(async (p) => { asked.push(p); return pages[p]; });
    expect(asked).toEqual([0, 1]);
    expect(rows.map((r) => r.id)).toEqual([3, 2, 1]);
  });

  it('takes a plain list as everything (demo and older backends)', async () => {
    const rows = await fetchAllPages(async () => [row(1, '2026-01-01')]);
    expect(rows).toHaveLength(1);
  });

  it('stops on an empty page even if the server never says last', async () => {
    let calls = 0;
    const rows = await fetchAllPages(async () => { calls++; return { content: [], last: false, totalElements: 0 }; });
    expect(rows).toEqual([]);
    expect(calls).toBe(1);
  });
});

describe('months', () => {
  it('first loads this month and the 6 before it', () => {
    expect(firstLoadFrom(new Date(2026, 11, 28))).toBe('2026-06');
    expect(firstLoadFrom(new Date(2026, 2, 1))).toBe('2025-09');
  });

  it('knows the last day of a month', () => {
    expect(lastDayOf('2026-02')).toBe('2026-02-28');
    expect(lastDayOf('2028-02')).toBe('2028-02-29');
    expect(lastDayOf('2026-11')).toBe('2026-11-30');
  });
});

describe('mergeById', () => {
  it('keeps one copy of each expense, newest first', () => {
    const merged = mergeById([row(5, '2026-12-01'), row(4, '2026-11-20')], [row(4, '2026-11-20'), row(1, '2026-05-02')]);
    expect(merged.map((r) => r.id)).toEqual([5, 4, 1]);
  });
});
