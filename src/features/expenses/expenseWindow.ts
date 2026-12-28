import type { Expense } from './expenseService';
import { daysIn, monthKey, shiftMonth } from '@/shared/analytics';

/**
 * The app loads expenses a few months at a time instead of all at once. The overview shows the last 6 months and
 * compares each with the month before it, so the first load covers this month and the 6 before it.
 */
export const FIRST_LOAD_MONTHS = 6;

/** 'yyyy-MM' of the earliest month the first load includes. */
export const firstLoadFrom = (now = new Date()) => shiftMonth(monthKey(now), -FIRST_LOAD_MONTHS);

export const firstDayOf = (key: string) => `${key}-01`;
export const lastDayOf = (key: string) => `${key}-${String(daysIn(key)).padStart(2, '0')}`;

/** One page of GET /expenses/myexpense?page=&size=. */
export type ExpensePage = { content: Expense[]; last: boolean; totalElements: number };

/** Older backends and the demo answer with the whole list as an array, whatever the paging parameters. */
export type ListOrPage = Expense[] | ExpensePage;

/** The server's largest page. */
export const PAGE_SIZE = 100;

/** Follows the pages until the last one. Returns every row, newest first, as the server sorted them. */
export async function fetchAllPages(fetchPage: (page: number) => Promise<ListOrPage>): Promise<Expense[]> {
  const rows: Expense[] = [];
  for (let page = 0; ; page++) {
    const data = await fetchPage(page);
    if (Array.isArray(data)) return data;
    rows.push(...data.content);
    if (data.last || data.content.length === 0) return rows;
  }
}

/** Adds rows from another load, keeping one copy of each id, newest first. */
export function mergeById(current: Expense[], more: Expense[]): Expense[] {
  const byId = new Map<number | string, Expense>();
  [...current, ...more].forEach((e, i) => byId.set(e.id ?? `new-${i}`, e));
  return [...byId.values()].sort((a, b) => b.date.localeCompare(a.date) || (b.id ?? 0) - (a.id ?? 0));
}
