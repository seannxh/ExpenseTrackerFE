import { API } from '@/features/auth/authService';
import { sum } from '@/shared/analytics';
import type { Expense } from './expenseService';
import type { ListOrPage } from './expenseWindow';
import { getStatus } from '@/shared/errors';

/** What the Transactions screen asks for. Dates are yyyy-MM-dd; category 'all' means any. */
export type TransactionsQuery = {
  search: string;
  category: string;
  sort: 'newest' | 'oldest' | 'high' | 'low';
  from: string;
  to: string;
  page: number;
};

export type TransactionsPage = {
  rows: Expense[];
  page: number;
  totalPages: number;
  /** Rows matching the filters, across every page. */
  count: number;
  /** Net spending of every match (refunds off, income left out), or null when the server can't say. */
  netSpent: number | null;
};

export const PAGE_SIZE = 25;

const SORT_PARAM: Record<TransactionsQuery['sort'], string> = {
  newest: 'desc', oldest: 'asc', high: 'amount_desc', low: 'amount_asc',
};

/** The filters as the API spells them. Empty filters are left out. */
export function filterParams(q: TransactionsQuery) {
  const params: Record<string, string> = {};
  if (q.search.trim()) params.search = q.search.trim();
  if (q.category !== 'all') params.category = q.category;
  if (q.from) params.startDate = q.from;
  if (q.to) params.endDate = q.to;
  return params;
}

/**
 * The same filtering, sorting and paging done in the browser, for the demo and for older backends that answer with
 * the whole list. Matches the server: newest first, and ties on amount are newest first too.
 */
export function pageLocally(all: Expense[], q: TransactionsQuery, size = PAGE_SIZE): TransactionsPage {
  const term = q.search.trim().toLowerCase();
  const matches = all.filter((e) => {
    const d = e.date.slice(0, 10);
    if (q.category !== 'all' && e.category.toLowerCase() !== q.category.toLowerCase()) return false;
    if (q.from && d < q.from) return false;
    if (q.to && d > q.to) return false;
    return !term || `${e.title} ${e.category}`.toLowerCase().includes(term);
  });
  const newest = (a: Expense, b: Expense) => b.date.localeCompare(a.date) || (b.id ?? 0) - (a.id ?? 0);
  const order = {
    newest,
    oldest: (a: Expense, b: Expense) => -newest(a, b),
    high: (a: Expense, b: Expense) => b.amount - a.amount || newest(a, b),
    low: (a: Expense, b: Expense) => a.amount - b.amount || newest(a, b),
  }[q.sort];
  const sorted = [...matches].sort(order);
  const totalPages = Math.max(1, Math.ceil(sorted.length / size));
  const page = Math.min(Math.max(q.page, 0), totalPages - 1);
  return {
    rows: sorted.slice(page * size, (page + 1) * size),
    page,
    totalPages,
    count: sorted.length,
    netSpent: sum(sorted),
  };
}

type ServerPage = { content: Expense[]; page: number; totalPages: number; totalElements: number };
type Totals = { count: number; netSpent: number; income: number };

/** One page from the server, plus the totals for every match. */
export async function fetchTransactions(q: TransactionsQuery, signal?: AbortSignal): Promise<TransactionsPage> {
  const filters = filterParams(q);
  const [pageAnswer, totals] = await Promise.all([
    API.get<ListOrPage>('expenses/myexpense', { params: { ...filters, sort: SORT_PARAM[q.sort], page: q.page, size: PAGE_SIZE }, signal }),
    API.get<Totals>('expenses/myexpense/totals', { params: filters, signal }).then((r) => r.data, (err) => err),
  ]);
  const data = pageAnswer.data;
  if (Array.isArray(data)) return pageLocally(data, q);
  if (getStatus(totals) === 404) {
    // A backend from before server-side paging: it ignores the category and amount sort, so page in the browser.
    const all = await API.get<ListOrPage>('expenses/myexpense', { params: { sort: 'desc' }, signal });
    return pageLocally(Array.isArray(all.data) ? all.data : all.data.content, q);
  }
  const page = data as unknown as ServerPage;
  const netSpent = totals && typeof totals === 'object' && 'netSpent' in totals ? Number(totals.netSpent) : null;
  return {
    rows: page.content,
    page: page.page,
    totalPages: Math.max(1, page.totalPages),
    count: page.totalElements,
    netSpent,
  };
}

/** Every match as a CSV file from the server, so an export is never cut to one page. */
export async function downloadTransactionsCsv(q: TransactionsQuery) {
  const { data } = await API.get<Blob>('expenses/export', {
    params: { ...filterParams(q), sort: SORT_PARAM[q.sort] },
    responseType: 'blob',
  });
  const url = URL.createObjectURL(data);
  const a = Object.assign(document.createElement('a'), { href: url, download: 'expenses.csv' });
  a.click();
  URL.revokeObjectURL(url);
}

