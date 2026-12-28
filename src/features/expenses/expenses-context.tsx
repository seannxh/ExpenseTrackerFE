import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { createExpense, deleteExpense, getExpenses, type Expense } from './expenseService';
import { ConfirmDialog } from '@/shared/ui';
import ExpenseSheet from './ExpenseSheet';
import { useProfile } from '@/features/settings/profile';
import { getSessionUser } from '@/features/auth/session';
import { getApiMessage, getStatus } from '@/shared/errors';
import { getBudgets, importExpenses, saveBudget, scanReceipt, type Budget, type NewExpense } from './moneyService';
import { budgetStatus } from '@/features/assistant/insights';
import { monthKey } from '@/shared/analytics';
import { formatMoney } from '@/shared/utils';
import ImportSheet from '@/features/import/ImportSheet';
import { useBank, type Bank } from '@/features/bank/useBank';
import { deleteMoneyIn, getMoneyIn, type MoneyIn } from '@/features/money-in/moneyInService';
import { isDemo } from '@/demo/flag';

/** A set of expenses to show on the overview. `evidence` tints them: the assistant is backing up a claim. */
export type Marks = { label: string; ids: number[]; evidence?: boolean };

type Ctx = {
  marks: Marks | null;
  setMarks: (m: Marks | null) => void;
  expenses: Expense[];
  loading: boolean;
  error: string;
  reload: () => Promise<void>;
  bank: Bank;
  budgets: Budget[];
  /** Resolves to false when it couldn't be saved (the user has already been told). */
  setBudget: (category: string, amount: number) => Promise<boolean>;
  scan: (file: File) => Promise<void>;
  scanning: boolean;
  openImport: () => void;
  moneyIn: MoneyIn[];
  openAdd: (type?: 'spent' | 'in') => void;
  openEditMoneyIn: (m: MoneyIn) => void;
  askDeleteMoneyIn: (m: MoneyIn) => void;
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
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState<{ open: boolean; editing: Expense | null; editingIn?: MoneyIn; type?: 'spent' | 'in'; note?: string }>({ open: false, editing: null });
  const [toDelete, setToDelete] = useState<Expense | null>(null);
  const [moneyIn, setMoneyIn] = useState<MoneyIn[]>([]);
  const [toDeleteIn, setToDeleteIn] = useState<MoneyIn | null>(null);
  const [marks, setMarks] = useState<Marks | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [scanning, setScanning] = useState(false);
  const [importing, setImporting] = useState(false);
  const { profile, saveTakeHome } = useProfile();
  // Local copy keyed per user: shows instantly, and keeps working if the server can't store it yet.
  const cacheKey = `takeHome:${getSessionUser()?.email ?? ''}`;
  const [takeHome, setTakeHomeState] = useState<number>(() => {
    try { return Number(localStorage.getItem(cacheKey) ?? localStorage.getItem('takeHome')) || 0; } catch { return 0; }
  });

  const load = useCallback(async (signal?: AbortSignal) => {
    setError('');
    // On its own: a failure here must not hide the user's expenses.
    getMoneyIn().then((m) => !signal?.aborted && Array.isArray(m) && setMoneyIn(m.map((x) => ({ ...x, amount: Number(x.amount) }))), (err) => console.warn('[money in] load failed', getStatus(err)));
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

  useEffect(() => {
    let live = true;
    // An older backend has no budgets; the rest of the app works without them.
    getBudgets().then((b) => live && Array.isArray(b) && setBudgets(b), (err) => console.warn('[budgets] load failed', getStatus(err)));
    return () => { live = false; };
  }, []);

  // Say it once per threshold per month, on whichever device notices first.
  useEffect(() => {
    if (loading) return;
    const month = monthKey(new Date());
    for (const s of budgetStatus(expenses, budgets, month)) {
      const key = `budgetAlert:${getSessionUser()?.email ?? ''}:${s.category}`;
      let told = 0;
      try { const [m, l] = (localStorage.getItem(key) ?? '').split('|'); told = m === month ? Number(l) || 0 : 0; } catch { /* ignore */ }
      if (s.level > told) toast.warning(s.text, { id: key, duration: 8000 });
      if (s.level !== told) try { localStorage.setItem(key, `${month}|${s.level}`); } catch { /* ignore */ }
    }
  }, [expenses, budgets, loading]);

  const refresh = useCallback(() => load(), [load]);
  const bank = useBank(refresh, (ids) => { setMarks({ label: 'From your bank', ids }); navigate('/dashboard'); });

  const setBudget = useCallback(async (category: string, amount: number) => {
    try {
      setBudgets(await saveBudget({ category, amount }));
      return true;
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t save that budget. Please try again.'));
      return false;
    }
  }, []);

  const undo = useCallback(async (ids: number[]) => {
    try {
      for (let i = 0; i < ids.length; i += 8) await Promise.all(ids.slice(i, i + 8).map((id) => deleteExpense(id)));
      toast.success(ids.length === 1 ? 'Removed' : `Removed ${ids.length} expenses`);
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t undo all of that. Check your transactions.'));
    }
    setMarks(null);
    await load();
  }, [load]);

  /** A clear receipt saves itself. Anything uncertain opens the form, already filled in. */
  const scan = useCallback(async (file: File) => {
    setScanning(true);
    try {
      const { expense, needsReview } = await scanReceipt(file);
      if (needsReview) {
        setSheet({ open: true, editing: expense, note: 'The date on the receipt wasn’t clear, so check it before saving.' });
        return;
      }
      const saved = normalize(await createExpense(expense));
      await load();
      setMarks({ label: 'From your receipt', ids: [saved.id!] });
      toast.success(`Saved ${saved.title}, ${formatMoney(saved.amount)}`, {
        duration: 10000,
        action: { label: 'Undo', onClick: () => undo([saved.id!]) },
        cancel: { label: 'Edit', onClick: () => setSheet({ open: true, editing: saved }) },
      });
    } catch (err) {
      const plain = err instanceof Error && !('isAxiosError' in err) ? err.message : '';
      toast.error(plain || getApiMessage(err, 'Couldn’t read that receipt. Try again, or add it by hand.'));
    } finally {
      setScanning(false);
    }
  }, [load, undo]);

  const runImport = async (rows: NewExpense[]) => {
    try {
      const { added, skipped } = await importExpenses(rows);
      await load();
      const ids = added.flatMap((e) => (e.id === undefined ? [] : [e.id]));
      const already = skipped ? ` ${skipped} ${skipped === 1 ? 'was' : 'were'} already there.` : '';
      if (!ids.length) { toast.info('Everything in that file is already in your expenses.'); return true; }
      setMarks({ label: 'From your statement', ids });
      toast.success(`Added ${ids.length} expense${ids.length === 1 ? '' : 's'}.${already}`, { duration: 15000, action: { label: 'Undo', onClick: () => undo(ids) } });
      return true;
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t import that file. Nothing was added.'));
      return false;
    }
  };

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

  const confirmDeleteIn = async () => {
    if (!toDeleteIn) return;
    setDeleting(true);
    try {
      await deleteMoneyIn(toDeleteIn.id);
      toast.success('Removed');
      setToDeleteIn(null);
      await load();
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t remove that. Please try again.'));
    } finally {
      setDeleting(false);
    }
  };

  const value = useMemo<Ctx>(() => ({
    expenses, loading, error, takeHome, setTakeHome, marks, setMarks, budgets, setBudget, scan, scanning, bank,
    openImport: () => setImporting(true),
    reload: () => load(),
    moneyIn,
    openAdd: (type) => setSheet({ open: true, editing: null, type }),
    openEditMoneyIn: (m) => setSheet({ open: true, editing: null, editingIn: m, type: 'in' }),
    askDeleteMoneyIn: setToDeleteIn,
    openEdit: (e) => setSheet({ open: true, editing: e }),
    askDelete: setToDelete,
  }), [expenses, loading, error, takeHome, setTakeHome, marks, load, budgets, setBudget, scan, scanning, bank, moneyIn]);

  return (
    <ExpensesContext.Provider value={value}>
      {children}
      <ExpenseSheet
        open={sheet.open}
        editing={sheet.editing}
        note={sheet.note}
        editingIn={sheet.editingIn}
        initialType={sheet.type}
        onClose={() => setSheet((s) => ({ ...s, open: false }))}
        onSaved={() => { setSheet((s) => ({ ...s, open: false })); load(); }}
      />
      <ImportSheet open={importing} demo={isDemo} expenses={expenses} onClose={() => setImporting(false)} onImport={runImport} />
      <ConfirmDialog
        open={!!toDelete}
        title="Delete this expense?"
        message={toDelete ? `“${toDelete.title || 'Untitled'}” will be permanently removed. This can’t be undone.` : ''}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
      <ConfirmDialog
        open={!!toDeleteIn}
        title="Remove this money in?"
        message={toDeleteIn ? `“${toDeleteIn.title}” will be permanently removed. This can’t be undone.` : ''}
        loading={deleting}
        onConfirm={confirmDeleteIn}
        onCancel={() => setToDeleteIn(null)}
      />
    </ExpensesContext.Provider>
  );
}
