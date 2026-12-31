// src/services/expenseService.ts
import { API } from '@/features/auth/authService';
import { fetchAllPages, PAGE_SIZE, type ListOrPage } from './expenseWindow';

import type { EntryKind } from './entryKind';

export type { EntryKind };
export { isExpense, isIncome, isMoneyIn, isRefund, signedAmount } from './entryKind';

export interface Expense {
  id?: number;
  title: string;   // must match ExpenseModel field names
  amount: number;        // always positive; kind says which way the money went
  category: string;
  date: string;          // yyyy-MM-dd
  kind?: EntryKind;      // missing on rows saved before refunds existed, which are all expenses; INCOME uses INCOME_SOURCES as its category
}

type ExpenseFilters = {
  startDate?: string;
  endDate?: string;
  sort?: 'asc' | 'desc';
  search?: string;
};

// GET /api/expenses/myexpense
export const getExpenses = async (filters: ExpenseFilters,signal?: AbortSignal) => {
  const res = await API.get<Expense[]>('expenses/myexpense', {
    params: filters,
    signal,           
  });
  return res.data;
};

// GET /api/expenses/myexpense with paging: every expense in the date range, a page at a time.
export const getExpensesInRange = (range: { startDate: string; endDate?: string }, signal?: AbortSignal) =>
  fetchAllPages(async (page) => (await API.get<ListOrPage>('expenses/myexpense', {
    params: { ...range, sort: 'desc', page, size: PAGE_SIZE },
    signal,
  })).data);

/** Whether anything is dated before `date` (yyyy-MM-dd), so the app knows to offer earlier months. */
export const hasExpensesBefore = async (date: string, signal?: AbortSignal) => {
  const { data } = await API.get<ListOrPage>('expenses/myexpense', {
    params: { endDate: dayBefore(date), page: 0, size: 1 },
    signal,
  });
  return !Array.isArray(data) && data.totalElements > 0;
};

const dayBefore = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  const prev = new Date(y, m - 1, d - 1);
  return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}-${String(prev.getDate()).padStart(2, '0')}`;
};

// GET /api/expenses/{id}
export const getExpenseById = async (id: number) => {
  const res = await API.get<Expense>(`expenses/${id}`);
  return res.data;
};

// POST /api/expenses/create
export const createExpense = async (expense: Omit<Expense, 'id'>, quiet = false) => {
  const res = await API.post<Expense>('expenses/create', expense, {
    headers: { 'Content-Type': 'application/json' },
    quiet,
  });
  return res.data;
};

// PUT /api/expenses/{id}
export const updateExpense = async (id: number, expense: Omit<Expense, 'id'>) => {
  const res = await API.put<Expense>(`expenses/${id}`, expense, {
    headers: { 'Content-Type': 'application/json' },
  });
  return res.data;
};

// DELETE /api/expenses/{id}
export const deleteExpense = async (id: number, quiet = false) => {
  await API.delete(`expenses/${id}`, { quiet });
};

export const getSummaryByCategory = async (params?: {
  startDate?: string;     
  endDate?: string;
}) => {
  const res = await API.get<Array<{ category: string; total: number }>>(
    'expenses/summary-by-category',
    { params }
  );
  return res.data;
};
