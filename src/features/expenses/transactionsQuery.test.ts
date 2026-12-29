import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Expense } from './expenseService';

const get = vi.fn();
vi.mock('@/features/auth/authService', () => ({ API: { get: (...args: unknown[]) => get(...args) } }));

const { fetchTransactions, filterParams, pageLocally } = await import('./transactionsQuery');

const q = { search: '', category: 'all', sort: 'newest' as const, from: '', to: '', page: 0 };
const row = (id: number, date: string, amount: number, extra: Partial<Expense> = {}): Expense =>
  ({ id, date, amount, title: `Row ${id}`, category: 'Food', ...extra });

const rows = [
  row(1, '2026-05-01', 10),
  row(2, '2026-05-02', 30, { category: 'Gas' }),
  row(3, '2026-05-03', 10),
  row(4, '2026-05-04', 5, { kind: 'REFUND' }),
  row(5, '2026-05-05', 900, { kind: 'INCOME', category: 'Paycheck' }),
];

describe('filterParams', () => {
  it('sends only the filters that are set', () => {
    expect(filterParams(q)).toEqual({});
    expect(filterParams({ ...q, search: ' gas ', category: 'Gas', from: '2026-01-01', to: '2026-02-01' }))
      .toEqual({ search: 'gas', category: 'Gas', startDate: '2026-01-01', endDate: '2026-02-01' });
  });
});

describe('pageLocally', () => {
  it('pages newest first and counts every match', () => {
    const p = pageLocally(rows, q, 2);
    expect(p.rows.map((r) => r.id)).toEqual([5, 4]);
    expect(p.totalPages).toBe(3);
    expect(p.count).toBe(5);
    expect(p.netSpent).toBe(45); // 10 + 30 + 10 - 5; income is not spending
  });

  it('sorts by amount with newest first on ties, like the server', () => {
    expect(pageLocally(rows, { ...q, sort: 'low' }).rows.map((r) => r.id)).toEqual([4, 3, 1, 2, 5]);
    expect(pageLocally(rows, { ...q, sort: 'high' }).rows.map((r) => r.id)).toEqual([5, 2, 3, 1, 4]);
  });

  it('filters and moves a page past the end back to the last page', () => {
    const p = pageLocally(rows, { ...q, category: 'food', page: 9 }, 2);
    expect(p.page).toBe(1);
    expect(p.rows.map((r) => r.id)).toEqual([1]);
  });
});

describe('fetchTransactions', () => {
  beforeEach(() => { get.mockReset(); }); // braces: a returned function would run as a cleanup hook

  it('asks the server for one page and the totals of every match', async () => {
    get.mockImplementation(async (path: string) => (path === 'expenses/myexpense'
      ? { data: { content: [rows[0]], page: 1, totalPages: 4, totalElements: 76 } }
      : { data: { count: 76, netSpent: 123.45, income: 0 } }));
    const p = await fetchTransactions({ ...q, sort: 'high', category: 'Food', page: 1 });
    expect(get.mock.calls[0][1].params).toEqual({ category: 'Food', sort: 'amount_desc', page: 1, size: 25 });
    expect(get.mock.calls[1][1].params).toEqual({ category: 'Food' });
    expect(p).toMatchObject({ page: 1, totalPages: 4, count: 76, netSpent: 123.45 });
  });

  it('still shows the list when the totals request fails', async () => {
    get.mockImplementation(async (path: string) => {
      if (path === 'expenses/myexpense') return { data: { content: [], page: 0, totalPages: 0, totalElements: 0 } };
      throw new Error('Network down');
    });
    const p = await fetchTransactions(q);
    expect(p.netSpent).toBeNull();
    expect(p.totalPages).toBe(1);
  });

  it('pages in the browser on a backend from before server paging (no totals endpoint)', async () => {
    get.mockImplementation(async (path: string, opts: { params: Record<string, unknown> }) => {
      if (path === 'expenses/myexpense/totals') throw { response: { status: 404 } };
      // An old backend ignores category and amount sorting, and pages only when asked.
      return opts.params.page === undefined ? { data: rows } : { data: { content: rows.slice(0, 2), page: 0, totalPages: 3, totalElements: 5 } };
    });
    const p = await fetchTransactions({ ...q, category: 'Gas' });
    expect(p.rows.map((r) => r.id)).toEqual([2]);
    expect(p.count).toBe(1);
  });

  it('pages in the browser when the answer is the whole list (demo, older backends)', async () => {
    get.mockResolvedValue({ data: rows });
    const p = await fetchTransactions({ ...q, search: 'row 2' });
    expect(p.rows.map((r) => r.id)).toEqual([2]);
    expect(get).toHaveBeenCalledTimes(2); // the page and the totals are asked for together
  });
});
