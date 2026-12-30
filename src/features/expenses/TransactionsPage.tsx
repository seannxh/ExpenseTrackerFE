import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, FileUp, Search } from 'lucide-react';
import { Button } from '@/shared/ui';
import { Loading } from '@/shared/PageLoader';
import { during } from '@/shared/waiting';
import { control, DateField, SelectMenu } from '@/shared/pickers';
import TransactionList from './TransactionList';
import { useExpenses } from './expenses-context';
import { isMoneyIn } from './expenseService';
import { CATEGORIES, cn, formatMoney } from '@/shared/utils';
import { isDemo } from '@/demo/flag';
import { toast } from 'sonner';
import { getApiMessage } from '@/shared/errors';
import { downloadTransactionsCsv, fetchTransactions, pageLocally, PAGE_SIZE, type TransactionsPage as Page, type TransactionsQuery } from './transactionsQuery';

const SORTS: { value: TransactionsQuery['sort']; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'high', label: 'Highest amount' },
  { value: 'low', label: 'Lowest amount' },
];

const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

/** Waits until typing pauses, so a search doesn't ask the server once per letter. */
function useSettled<T>(value: T, ms = 300) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return settled;
}

export default function TransactionsPage() {
  // `expenses` is only used to notice changes (add, edit, delete, import) and to list categories.
  const { expenses, error: loadError, openImport } = useExpenses();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState<TransactionsQuery['sort']>('newest');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(0);
  const [result, setResult] = useState<Page | null>(null);
  const [shownFor, setShownFor] = useState<TransactionsQuery | null>(null); // the filters the rows on screen belong to
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const search = useSettled(q);

  const invalidRange = !!from && !!to && to < from;
  const query = useMemo<TransactionsQuery>(() => ({ search, category, sort, from, to, page }), [search, category, sort, from, to, page]);

  // A new filter starts again at the first page.
  useEffect(() => { setPage(0); }, [search, category, sort, from, to]);

  useEffect(() => {
    if (invalidRange) return;
    const c = new AbortController();
    setLoading(true);
    setError('');
    fetchTransactions(query, c.signal)
      .then((r) => {
        setResult(r);
        setShownFor(query);
        if (r.page !== query.page) setPage(r.page); // e.g. the last row of the last page was deleted
      })
      .catch((err) => {
        if (err?.name === 'CanceledError' || err?.name === 'AbortError') return;
        setError('We couldn’t load this page of transactions. Check your connection and try again.');
      })
      .finally(() => { if (!c.signal.aborted) setLoading(false); });
    return () => c.abort();
  }, [query, invalidRange, expenses]);

  const categories = useMemo(
    () => [...new Set([...CATEGORIES, ...expenses.map((e) => e.category)])],
    [expenses],
  );

  const exportCsv = async () => {
    if (isDemo) { // the demo's frame blocks downloads, and the demo keeps every row in the browser anyway
      const all = pageLocally(expenses, { ...query, page: 0 }, Number.MAX_SAFE_INTEGER).rows;
      const rows = [['Date', 'Description', 'Category', 'Amount'], ...all.map((e) => [e.date.slice(0, 10), e.title, e.category, (isMoneyIn(e) ? -e.amount : e.amount).toFixed(2)])]; // money in is negative, like a bank statement
      const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n');
      await navigator.clipboard.writeText(csv).then(() => toast.success('CSV copied'), () => toast.error('Your browser blocked copying.'));
      return;
    }
    try {
      await during('Preparing your CSV', () => downloadTransactionsCsv(query));
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t export your transactions. Please try again.'));
    }
  };

  const count = invalidRange ? 0 : result?.count ?? 0;
  const first = count === 0 ? 0 : (result?.page ?? 0) * PAGE_SIZE + 1;
  const last = Math.min(count, first + (result?.rows.length ?? 0) - 1);
  const totalPages = result?.totalPages ?? 1;
  const showError = error || loadError;
  const changing = !!result && loading && shownFor !== query; // not when the same rows are only being refreshed

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Transactions</h1>
          <p className="mt-1 text-sm text-muted">
            {!result && loading ? 'Loading…'
              : `${count} transaction${count === 1 ? '' : 's'}${result?.netSpent == null || invalidRange ? '' : ` · ${formatMoney(result.netSpent)} spent`}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={openImport}><FileUp className="h-4 w-4" /> Import statement</Button>
        <Button variant="secondary" onClick={exportCsv} disabled={count === 0}>
          <Download className="h-4 w-4" /> {isDemo ? 'Copy CSV' : 'Export CSV'}
        </Button>
        </div>
      </div>

      <div>
        <div className="grid grid-cols-2 items-center gap-3 pb-6 md:flex md:flex-wrap">
          <div className="relative col-span-2 min-w-52 flex-1 md:max-2xl:basis-full">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search description or category"
              aria-label="Search expenses" className={cn(control, 'border-line pl-9')} />
          </div>
          <SelectMenu aria-label="Filter by category" value={category} onChange={setCategory} className="md:w-44"
            options={[{ value: 'all', label: 'All categories' }, ...categories]} />
          <SelectMenu aria-label="Sort" value={sort} onChange={(v) => setSort(v as typeof sort)} options={SORTS} className="md:w-40" />
          <DateField label="From date" placeholder="From" value={from} onChange={setFrom} className="md:w-36" />
          <DateField label="To date" placeholder="To" value={to} onChange={setTo} className="md:w-36" />
          {(q || category !== 'all' || from || to) && (
            <Button variant="ghost" className="col-span-2 justify-self-start md:col-span-1" onClick={() => { setQ(''); setCategory('all'); setFrom(''); setTo(''); }}>Clear</Button>
          )}
        </div>
        {invalidRange && <p className="border-b border-line bg-danger-soft px-4 py-2 text-sm text-danger">The end date must be on or after the start date.</p>}
        {showError && <p role="alert" className="border-b border-line bg-danger-soft px-4 py-2 text-sm text-danger">{showError}</p>}
        <div className="relative">
        {changing && <div className="pointer-events-none absolute inset-0 z-10"><Loading label="Updating the list" className="sticky top-1/3 min-h-48" /></div>}
        <div className={cn('transition-opacity', changing && 'opacity-25 delay-[400ms]')}>
        <TransactionList
          items={invalidRange ? [] : result?.rows ?? []}
          loading={!result && loading}
          byDay={sort === 'newest' || sort === 'oldest'}
          emptyHint={q || category !== 'all' || from || to ? 'Nothing matches those filters. Try widening them.' : undefined}
        />
        </div>
        </div>
        {count > 0 && (
          <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm text-muted">
            <span aria-live="polite">Showing {first}–{last} of {count}</span>
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" disabled={page === 0 || loading} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
                  <ChevronLeft className="h-4 w-4" /> Previous
                </Button>
                <span className="tabular-nums">Page {(result?.page ?? 0) + 1} of {totalPages}</span>
                <Button variant="secondary" size="sm" disabled={page >= totalPages - 1 || loading} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </nav>
        )}
      </div>
    </div>
  );
}
