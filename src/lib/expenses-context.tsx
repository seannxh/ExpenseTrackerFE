import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { deleteExpense, getExpenses, type Expense } from '../services/expenseService';
import { ConfirmDialog } from '../components/ui';
import ExpenseSheet from '../components/ExpenseSheet';
import { useProfile } from './profile';
import { getSessionUser } from './session';
import { getApiMessage } from './errors';

/** Rows the assistant is pointing at, and why. */
export type Marks = { label: string; ids: number[] };

type Ctx = {
  marks: Marks | null;
  setMarks: (m: Marks | null) => void;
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
  const [marks, setMarks] = useState<Marks | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { profile, saveTakeHome } = useProfile();
  // Local copy keyed per user: shows instantly, and keeps working if the server can't store it yet.
  const cacheKey = `takeHome:${getSessionUser()?.email ?? ''}`;
  const [takeHome, setTakeHomeState] = useState<number>(() => {
    try { return Number(localStorage.getItem(cacheKey) ?? localStorage.getItem('takeHome')) || 0; } catch { return 0; }
  });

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

  const cache = useCallback((v: number) => {
    try { localStorage.setItem(cacheKey, String(v)); } catch { /* ignore */ }
  }, [cacheKey]);

  // The account is the source of truth once the profile has loaded.
  useEffect(() => {
    if (!profile || !('monthlyTakeHome' in profile)) return; // older backend: keep the local copy
    const server = Number(profile.monthlyTakeHome) || 0;
    if (server > 0) {
      setTakeHomeState(server);
      cache(server);
    } else if (takeHome > 0) {
      // first sign-in after this feature shipped: move the locally stored amount onto the account
      saveTakeHome(takeHome).catch(() => { /* keep the local copy; user can re-save */ });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  const setTakeHome = useCallback((n: number) => {
    const v = Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
    setTakeHomeState(v);
    cache(v);
    saveTakeHome(v).then(
      () => toast.success('Monthly take-home saved'),
      (err) => {
        console.error('[take-home] save failed', err);
        toast.error(getApiMessage(err, 'Couldn’t save your take-home to your account. It’s kept on this device for now.'));
      },
    );
  }, [cache, saveTakeHome]);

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
    expenses, loading, error, takeHome, setTakeHome, marks, setMarks,
    reload: () => load(),
    openAdd: () => setSheet({ open: true, editing: null }),
    openEdit: (e) => setSheet({ open: true, editing: e }),
    askDelete: setToDelete,
  }), [expenses, loading, error, takeHome, setTakeHome, marks, load]);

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
