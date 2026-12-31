import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { createExpense, deleteExpense, getExpensesInRange, hasExpensesBefore, type Expense } from './expenseService';
import { firstDayOf, firstLoadFrom, lastDayOf, mergeById } from './expenseWindow';
import { ConfirmDialog } from '@/shared/ui';
import ExpenseSheet from './ExpenseSheet';
import { useProfile } from '@/features/settings/profile';
import { getSessionUser } from '@/features/auth/session';
import { getApiMessage, getStatus } from '@/shared/errors';
import { getBudgets, importExpenses, saveBudget, scanReceipt, type Budget, type NewExpense } from './moneyService';
import { budgetStatus } from '@/features/assistant/insights';
import { monthKey, shiftMonth } from '@/shared/analytics';
import { formatMoney } from '@/shared/utils';
import { roundMoney } from '@/shared/money';
import ImportSheet from '@/features/import/ImportSheet';
import { useBank, type Bank } from '@/features/bank/useBank';
import { isDemo } from '@/demo/flag';
import { readSaved, writeSaved } from '@/shared/savedNumbers';
import { storage } from '@/shared/storage';
import { during } from '@/shared/waiting';

/** A set of expenses to show on the overview. `evidence` tints them: the assistant is backing up a claim. */
export type Marks = { label: string; ids: number[]; evidence?: boolean };

type Ctx = {
  marks: Marks | null;
  setMarks: (m: Marks | null) => void;
  /** Expenses from `loadedFrom` on. Older months load on request. */
  expenses: Expense[];
  loading: boolean;
  error: string;
  reload: () => Promise<void>;
  /** When the numbers showing were saved on this device; null once fresh ones have loaded. */
  savedAt: string | null;
  /** 'yyyy-MM' of the earliest month in `expenses`. */
  loadedFrom: string;
  /** True when there are expenses older than `loadedFrom` that haven't been loaded. */
  hasEarlier: boolean;
  loadingEarlier: boolean;
  /** Loads every month from `month` ('yyyy-MM') up to what is already loaded. */
  showFrom: (month: string) => Promise<void>;
  bank: Bank;
  budgets: Budget[];
  /** Resolves to false when it couldn't be saved (the user has already been told). */
  setBudget: (category: string, amount: number) => Promise<boolean>;
  /** Loads the expenses again without covering the page. */
  refresh: () => Promise<void>;
  scan: (file: File) => Promise<void>;
  /** The same scan for the chat, which shows the wait and the result itself. Null: the form is open to check the date. */
  scanQuietly: (file: File) => Promise<Expense | null>;
  scanning: boolean;
  openImport: () => void;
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

/** Why a receipt couldn't be read: our own words for a photo the browser can't open, or what the server said. */
export const receiptProblem = (err: unknown) =>
  (err instanceof Error && !('isAxiosError' in err) && err.message) || getApiMessage(err, 'Couldn’t read that receipt. Try again, or add it by hand.');

const normalize = (e: Expense): Expense => ({ ...e, amount: roundMoney(Number(e.amount)), title: e.title ?? '', category: e.category || 'Other' });

export function ExpensesProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  // Show the last numbers this device loaded right away, while the server (which sleeps when idle) wakes up.
  const [saved] = useState(() => (isDemo ? null : readSaved<Expense[]>('expenses', getSessionUser()?.email)));
  const [expenses, setExpenses] = useState<Expense[]>(() => saved?.data ?? []);
  const [loading, setLoading] = useState(!saved);
  const [savedAt, setSavedAt] = useState<string | null>(saved?.at ?? null);
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState<{ open: boolean; editing: Expense | null; note?: string }>({ open: false, editing: null });
  const [toDelete, setToDelete] = useState<Expense | null>(null);
  const [marks, setMarks] = useState<Marks | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [scanning, setScanning] = useState(false);
  const [importing, setImporting] = useState(false);
  const { profile, saveTakeHome } = useProfile();
  // Local copy keyed per user: shows instantly, and keeps working if the server can't store it yet.
  const cacheKey = `takeHome:${getSessionUser()?.email ?? ''}`;
  const [takeHome, setTakeHomeState] = useState<number>(() => {
    try { return Number(storage().getItem(cacheKey) ?? storage().getItem('takeHome')) || 0; } catch { return 0; }
  });

  const [loadedFrom, setLoadedFrom] = useState(firstLoadFrom);
  const fromRef = useRef(loadedFrom); // read by load() without making it change identity
  const [hasEarlier, setHasEarlier] = useState(false);
  const [loadingEarlier, setLoadingEarlier] = useState(false);

  const checkEarlier = useCallback((month: string, signal?: AbortSignal) => {
    hasExpensesBefore(firstDayOf(month), signal).then(setHasEarlier, () => setHasEarlier(false));
  }, []);

  /** (Re)loads every month that is showing: by default this month and the 6 before it. */
  const load = useCallback(async (signal?: AbortSignal) => {
    setError('');
    try {
      const data = (await getExpensesInRange({ startDate: firstDayOf(fromRef.current) }, signal) ?? []).map(normalize);
      setExpenses(data);
      setSavedAt(null);
      checkEarlier(fromRef.current, signal);
    } catch (err: any) {
      if (err?.name === 'CanceledError' || err?.name === 'AbortError') return;
      console.error('[expenses] load failed', err);
      setError('We couldn’t load your expenses. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [checkEarlier]);

  // Keep this device's copy in step with what's showing, adds and deletes included, once fresh data has loaded.
  useEffect(() => {
    if (!isDemo && !loading && !savedAt && !error) writeSaved('expenses', getSessionUser()?.email, expenses);
  }, [expenses, loading, savedAt, error]);

  const showFrom = useCallback(async (month: string) => {
    const before = fromRef.current;
    if (month >= before) return;
    setLoadingEarlier(true);
    try {
      const older = await during('Finding earlier months', () => getExpensesInRange({ startDate: firstDayOf(month), endDate: lastDayOf(shiftMonth(before, -1)) }));
      fromRef.current = month;
      setLoadedFrom(month);
      setExpenses((cur) => mergeById(cur, older.map(normalize)));
      checkEarlier(month);
    } catch (err) {
      console.error('[expenses] loading earlier months failed', err);
      toast.error('Couldn’t load earlier months. Check your connection and try again.');
    } finally {
      setLoadingEarlier(false);
    }
  }, [checkEarlier]);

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
      try { const [m, l] = (storage().getItem(key) ?? '').split('|'); told = m === month ? Number(l) || 0 : 0; } catch { /* ignore */ }
      if (s.level > told) toast.warning(s.text, { id: key, duration: 8000 });
      if (s.level !== told) try { storage().setItem(key, `${month}|${s.level}`); } catch { /* ignore */ }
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

  const undo = useCallback((ids: number[]) => during('Undoing that', async () => {
    try {
      for (let i = 0; i < ids.length; i += 8) await Promise.all(ids.slice(i, i + 8).map((id) => deleteExpense(id)));
      toast.success(ids.length === 1 ? 'Removed' : `Removed ${ids.length} expenses`);
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t undo all of that. Check your transactions.'));
    }
    setMarks(null);
    await load();
  }), [load]);

  /** A clear receipt saves itself. Anything uncertain opens the form, already filled in, and answers null. */
  const takeReceipt = useCallback(async (file: File, quiet: boolean) => {
    setScanning(true);
    try {
      const { expense, needsReview } = await scanReceipt(file, quiet);
      if (needsReview) {
        setSheet({ open: true, editing: expense, note: 'The date on the receipt wasn’t clear, so check it before saving.' });
        return null;
      }
      const saved = normalize(await createExpense(expense, quiet));
      await load();
      return saved;
    } finally {
      setScanning(false);
    }
  }, [load]);

  const scanQuietly = useCallback((file: File) => takeReceipt(file, true), [takeReceipt]);

  const scan = useCallback((file: File) => during('Reading your receipt', async () => {
    try {
      const saved = await takeReceipt(file, false);
      if (!saved) return;
      setMarks({ label: 'From your receipt', ids: [saved.id!] });
      toast.success(`Saved ${saved.title}, ${formatMoney(saved.amount)}`, {
        duration: 10000,
        action: { label: 'Undo', onClick: () => undo([saved.id!]) },
        cancel: { label: 'Edit', onClick: () => setSheet({ open: true, editing: saved }) },
      });
    } catch (err) {
      toast.error(receiptProblem(err));
    }
  }), [takeReceipt, undo]);

  const runImport = (rows: NewExpense[]) => during('Adding to your expenses', async () => {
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
  });

  const cache = useCallback((v: number) => {
    try { storage().setItem(cacheKey, String(v)); } catch { /* ignore */ }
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
    expenses, loading, error, savedAt, takeHome, setTakeHome, marks, setMarks, budgets, setBudget, scan, scanQuietly, scanning, bank, refresh,
    loadedFrom, hasEarlier, loadingEarlier, showFrom,
    openImport: () => setImporting(true),
    reload: () => during('Loading your expenses', () => load()),
    openAdd: () => setSheet({ open: true, editing: null }),
    openEdit: (e) => setSheet({ open: true, editing: e }),
    askDelete: setToDelete,
  }), [expenses, loading, error, savedAt, takeHome, setTakeHome, marks, load, budgets, setBudget, scan, scanQuietly, scanning, bank, refresh,
    loadedFrom, hasEarlier, loadingEarlier, showFrom]);

  return (
    <ExpensesContext.Provider value={value}>
      {children}
      <ExpenseSheet
        open={sheet.open}
        editing={sheet.editing}
        note={sheet.note}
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
    </ExpensesContext.Provider>
  );
}
