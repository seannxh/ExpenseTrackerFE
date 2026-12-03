import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { deleteExpense, getExpenses, type Expense } from '../services/expenseService';
import { ConfirmDialog } from '../components/ui';
import ExpenseSheet from '../components/ExpenseSheet';

type Ctx = {
  expenses: Expense[];
  loading: boolean;
  error: string;
  reload: () => Promise<void>;
  openAdd: () => void;
  openEdit: (e: Expense) => void;
  askDelete: (e: Expense) => void;
  takeHome: number;
  setTakeHome: (n: number) => void;
};

const ExpensesContext = createContext<Ctx | null>(null);

export const useExpenses = () => {
  const ctx = useContext(ExpensesContext);
  if (!ctx) throw new Error('useExpenses must be used inside <ExpensesProvider>');
  return ctx;
};

const normalize = (e: Expense): Expense => ({ ...e, amount: Number(e.amount), title: e.title ?? '', category: e.category || 'Other' });

export function ExpensesProvider({ children }: { children: ReactNode }) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState<{ open: boolean; editing: Expense | null }>({ open: false, editing: null });
  const [toDelete, setToDelete] = useState<Expense | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [takeHome, setTakeHomeState] = useState<number>(() => Number(localStorage.getItem('takeHome')) || 0);

  const load = useCallback(async (signal?: AbortSignal) => {
    setError('');
    try {
      const data = await getExpenses({ sort: 'desc' }, signal);
      setExpenses((data ?? []).map(normalize));
    } catch (err: any) {
      if (err?.name === 'CanceledError' || err?.name === 'AbortError') return;
      console.error('[expenses] load failed', err);
      setError('We couldn’t load your expenses. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const c = new AbortController();
    load(c.signal);
    return () => c.abort();
  }, [load]);

  const setTakeHome = useCallback((n: number) => {
    const v = Number.isFinite(n) && n > 0 ? n : 0;
    setTakeHomeState(v);
    try { localStorage.setItem('takeHome', String(v)); } catch { /* ignore */ }
  }, []);

  const confirmDelete = async () => {
    if (!toDelete?.id) return;
    setDeleting(true);
    try {
      await deleteExpense(toDelete.id);
      toast.success('Expense deleted');
      setToDelete(null);
      await load();
    } catch (err) {
      console.error('Delete failed:', err);
      toast.error('Couldn’t delete that expense. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const value = useMemo<Ctx>(() => ({
    expenses, loading, error, takeHome, setTakeHome,
    reload: () => load(),
    openAdd: () => setSheet({ open: true, editing: null }),
    openEdit: (e) => setSheet({ open: true, editing: e }),
    askDelete: setToDelete,
  }), [expenses, loading, error, takeHome, setTakeHome, load]);

  return (
    <ExpensesContext.Provider value={value}>
      {children}
      <ExpenseSheet
        open={sheet.open}
        editing={sheet.editing}
        onClose={() => setSheet((s) => ({ ...s, open: false }))}
        onSaved={() => { setSheet((s) => ({ ...s, open: false })); load(); }}
      />
      <ConfirmDialog
        open={!!toDelete}
        title="Delete this expense?"
        message={toDelete ? `“${toDelete.title || 'Untitled'}” will be permanently removed. This can’t be undone.` : ''}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </ExpensesContext.Provider>
  );
}
