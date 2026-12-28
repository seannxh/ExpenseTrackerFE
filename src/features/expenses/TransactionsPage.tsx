import { useMemo, useState } from 'react';
import { Download, FileUp, Search } from 'lucide-react';
import { Button } from '@/shared/ui';
import { useSearchParams } from 'react-router-dom';
import MoneyInList from '@/features/money-in/MoneyInList';
import TransactionList from './TransactionList';
import { useExpenses } from './expenses-context';
import { CATEGORIES, cn, formatMoney } from '@/shared/utils';
import { sum } from '@/shared/analytics';
import { isDemo } from '@/demo/flag';
import { toast } from 'sonner';

const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

export default function TransactionsPage() {
  const { expenses, moneyIn, loading, error, openImport } = useExpenses();
  const [params, setParams] = useSearchParams();
  const showIn = params.get('show') === 'in';
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState<'newest' | 'oldest' | 'high' | 'low'>('newest');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const categories = useMemo(
    () => [...new Set([...CATEGORIES, ...expenses.map((e) => e.category)])],
    [expenses],
  );
  const invalidRange = !!from && !!to && to < from;

  const items = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = expenses.filter((e) => {
      const d = e.date.slice(0, 10);
      if (category !== 'all' && e.category !== category) return false;
      if (from && d < from) return false;
      if (to && d > to) return false;
      if (term && !`${e.title} ${e.category}`.toLowerCase().includes(term)) return false;
      return true;
    });
    const cmp = {
      newest: (a: typeof list[0], b: typeof list[0]) => b.date.localeCompare(a.date),
      oldest: (a: typeof list[0], b: typeof list[0]) => a.date.localeCompare(b.date),
      high: (a: typeof list[0], b: typeof list[0]) => b.amount - a.amount,
      low: (a: typeof list[0], b: typeof list[0]) => a.amount - b.amount,
    }[sort];
    return list.sort(cmp);
  }, [expenses, q, category, sort, from, to]);

  const received = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = moneyIn.filter((m) => (!from || m.date >= from) && (!to || m.date <= to) && (!term || `${m.title} ${m.kind}`.toLowerCase().includes(term)));
    const by = { newest: (a: typeof list[0], b: typeof list[0]) => b.date.localeCompare(a.date), oldest: (a: typeof list[0], b: typeof list[0]) => a.date.localeCompare(b.date),
      high: (a: typeof list[0], b: typeof list[0]) => b.amount - a.amount, low: (a: typeof list[0], b: typeof list[0]) => a.amount - b.amount }[sort];
    return list.sort(by);
  }, [moneyIn, q, from, to, sort]);

  const exportCsv = async () => {
    const rows = showIn ? [['Date', 'Description', 'Kind', 'Amount'], ...received.map((m) => [m.date, m.title, m.kind, m.amount.toFixed(2)])] : [['Date', 'Description', 'Category', 'Amount'], ...items.map((e) => [e.date.slice(0, 10), e.title, e.category, e.amount.toFixed(2)])];
    const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n');
    if (isDemo) { // the demo's frame blocks downloads
      await navigator.clipboard.writeText(csv).then(() => toast.success('CSV copied'), () => toast.error('Your browser blocked copying.'));
      return;
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: showIn ? 'money-in.csv' : 'expenses.csv' });
    a.click();
    URL.revokeObjectURL(url);
  };

  const field = 'h-11 min-w-0 rounded-md border border-line bg-surface px-3 text-base sm:text-sm';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Transactions</h1>
          <p className="mt-1 text-sm text-muted">
            {loading ? 'Loading…' : showIn ? `${received.length} deposit${received.length === 1 ? '' : 's'} · ${formatMoney(received.reduce((s, m) => s + m.amount, 0))} received` : `${items.length} expense${items.length === 1 ? '' : 's'} · ${formatMoney(sum(items))} total`}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={openImport}><FileUp className="h-4 w-4" /> Import statement</Button>
        <Button variant="secondary" onClick={exportCsv} disabled={(showIn ? received : items).length === 0}>
          <Download className="h-4 w-4" /> {isDemo ? 'Copy CSV' : 'Export CSV'}
        </Button>
        </div>
      </div>

      <div className="flex gap-6 border-b border-line" role="group" aria-label="What to show">
        {[{ on: !showIn, label: 'Spending', to: '' }, { on: showIn, label: 'Money in', to: 'show=in' }].map((t) => (
          <button key={t.label} aria-pressed={t.on} onClick={() => setParams(t.to, { replace: true })}
            className={cn('-mb-px h-11 border-b-[3px] font-semibold cursor-pointer', t.on ? 'border-brand text-fg' : 'border-transparent text-muted hover:text-fg')}>{t.label}</button>
        ))}
      </div>

      <div>
        <div className="flex flex-wrap items-center gap-3 pb-6">
          <div className="relative min-w-52 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={showIn ? 'Search money in' : 'Search description or category'}
              aria-label={showIn ? 'Search money in' : 'Search expenses'} className={`${field} w-full pl-9`} />
          </div>
          {!showIn && <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category" className={field}>
            <option value="all">All categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>}
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort" className={field}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="high">Highest amount</option>
            <option value="low">Lowest amount</option>
          </select>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" className={`${field} flex-1 px-2 sm:px-3`} />
            <span className="text-muted">–</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" className={`${field} flex-1 px-2 sm:px-3`} />
          </div>
          {(q || category !== 'all' || from || to) && (
            <Button variant="ghost" size="sm" onClick={() => { setQ(''); setCategory('all'); setFrom(''); setTo(''); }}>Clear</Button>
          )}
        </div>
        {invalidRange && <p className="border-b border-line bg-danger-soft px-4 py-2 text-sm text-danger">The end date must be on or after the start date.</p>}
        {error && <p role="alert" className="border-b border-line bg-danger-soft px-4 py-2 text-sm text-danger">{error}</p>}
        {showIn ? <MoneyInList items={invalidRange ? [] : received} emptyHint={moneyIn.length ? 'Nothing matches those filters. Try widening them.' : undefined} /> : <TransactionList
          items={invalidRange ? [] : items}
          loading={loading}
          byDay={sort === 'newest' || sort === 'oldest'}
          emptyHint={expenses.length ? 'Nothing matches those filters. Try widening them.' : undefined}
        />}
      </div>
    </div>
  );
}
