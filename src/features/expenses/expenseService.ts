// src/services/expenseService.ts
import { API } from '@/features/auth/authService';

export interface Expense {
  id?: number;
  title: string;   // must match ExpenseModel field names
  amount: number;  // negative for a refund
  category: string;
  date: string;          // yyyy-MM-dd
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

// GET /api/expenses/{id}
export const getExpenseById = async (id: number) => {
  const res = await API.get<Expense>(`expenses/${id}`);
  return res.data;
};

/** The API takes a positive amount and says separately that it is a refund. */
const toBody = (e: Omit<Expense, 'id'>) => ({ ...e, amount: Math.abs(e.amount), refund: e.amount < 0 });

// POST /api/expenses/create
export const createExpense = async (expense: Omit<Expense, 'id'>) => {
  const res = await API.post<Expense>('expenses/create', toBody(expense), {
    headers: { 'Content-Type': 'application/json' },
  });
  return res.data;
};

// PUT /api/expenses/{id}
export const updateExpense = async (id: number, expense: Omit<Expense, 'id'>) => {
  const res = await API.put<Expense>(`expenses/${id}`, toBody(expense), {
    headers: { 'Content-Type': 'application/json' },
  });
  return res.data;
};

// DELETE /api/expenses/{id}
export const deleteExpense = async (id: number) => {
  await API.delete(`expenses/${id}`);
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
