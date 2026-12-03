import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Check, Pencil, PiggyBank, Tags, TrendingDown, Wallet } from 'lucide-react';
import { Button, Card } from '../components/ui';
import StatCard from '../components/StatCard';
import { CategoryDonut, SpendingTrend } from '../components/Charts';
import TransactionList from '../components/TransactionList';
import PeriodSelect from '../components/PeriodSelect';
import { useExpenses } from '../lib/expenses-context';
import { buildSeries, byCategory, getRanges, inRange, sum, type PeriodKey } from '../lib/analytics';
import { useProfile } from '../lib/profile';
import { categoryMeta, formatMoney } from '../lib/utils';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

function TakeHomeEditor() {
  const { takeHome, setTakeHome } = useExpenses();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const commit = () => {
    setTakeHome(Number(draft));
    setEditing(false);
  };

  if (editing) {
    return (
      <form onSubmit={(e) => { e.preventDefault(); commit(); }} className="flex items-center gap-2">
        <span className="text-[28px] font-semibold leading-none">$</span>
        <input
          autoFocus inputMode="decimal" value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commit}
          aria-label="Monthly take-home"
          className="h-9 w-32 rounded-lg border border-line bg-surface px-2 text-xl font-semibold focus:outline-none focus:ring-2 focus:ring-brand/40"
        />
        <button type="submit" aria-label="Save" className="rounded-lg p-1.5 text-success hover:bg-success-soft"><Check className="h-4 w-4" /></button>
      </form>
    );
  }
  return (
    <button onClick={() => { setDraft(takeHome ? String(takeHome) : ''); setEditing(true); }}
      className="group inline-flex items-center gap-2 text-left cursor-pointer" aria-label="Edit monthly take-home">
      {takeHome > 0 ? formatMoney(takeHome) : <span className="text-muted">Set amount</span>}
      <Pencil className="h-4 w-4 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
    </button>
  );
}

export default function Dashboard() {
  const { expenses, loading, error, reload, takeHome } = useExpenses();
  const [period, setPeriod] = useState<PeriodKey>('month');

  const data = useMemo(() => {
    const { current, previous } = getRanges(period);
    const inPeriod = expenses.filter((e) => inRange(e, current));
    const prev = previous ? expenses.filter((e) => inRange(e, previous)) : null;
    const spent = sum(inPeriod);
    const prevSpent = prev ? sum(prev) : null;
    const cats = byCategory(inPeriod);
    const thisMonth = sum(expenses.filter((e) => inRange(e, getRanges('month').current)));
    return {
      spent,
      delta: prevSpent && prevSpent > 0 ? ((spent - prevSpent) / prevSpent) * 100 : null,
      cats,
      top: cats[0],
      series: buildSeries(inPeriod, current),
      thisMonth,
      count: inPeriod.length,
      recent: expenses.slice(0, 6),
    };
  }, [expenses, period]);

  const left = takeHome - data.thisMonth;
  const usedPct = takeHome > 0 ? Math.min((data.thisMonth / takeHome) * 100, 100) : 0;
  const { name } = useProfile();

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{greeting()}, {name.split(' ')[0]} 👋</h1>
          <p className="mt-1 text-sm text-muted">Here’s how your spending looks.</p>
        </div>
        <PeriodSelect value={period} onChange={setPeriod} />
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-4 rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger">
          <span className="inline-flex items-center gap-2"><AlertCircle className="h-4 w-4" /> {error}</span>
          <Button size="sm" variant="secondary" onClick={reload}>Retry</Button>
        </div>
      )}

      {/* KPI cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Summary">
        <StatCard label="Monthly take-home" icon={Wallet} loading={loading} value={<TakeHomeEditor />} sub="Click to edit" />
        <StatCard label="Spent" icon={TrendingDown} loading={loading} value={formatMoney(data.spent)}
          delta={data.delta} sub={data.delta != null ? 'vs previous period' : `${data.count} expense${data.count === 1 ? '' : 's'}`} />
        <StatCard label="Left this month" icon={PiggyBank} loading={loading}
          value={takeHome > 0 ? formatMoney(left) : '—'}
          sub={takeHome > 0 ? `${usedPct.toFixed(0)}% of take-home used` : 'Set your take-home to track this'}>
          {takeHome > 0 && (
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={Math.round(usedPct)} aria-valuemin={0} aria-valuemax={100}>
              <div className={`h-full rounded-full transition-all ${left < 0 ? 'bg-danger' : usedPct > 85 ? 'bg-warn' : 'bg-success'}`} style={{ width: `${usedPct}%` }} />
            </div>
          )}
        </StatCard>
        <StatCard label="Top category" icon={Tags} loading={loading}
          value={data.top ? data.top.name : '—'}
          sub={data.top ? `${formatMoney(data.top.value)} · ${Math.round((data.top.value / data.spent) * 100)}% of spend` : 'No spending yet'}>
          {data.top && <div className="mt-3 h-1.5 rounded-full" style={{ background: categoryMeta(data.top.name).color, width: '40%' }} />}
        </StatCard>
      </section>

      {/* Charts */}
      <section className="grid gap-4 lg:grid-cols-5">
        <Card className="p-6 lg:col-span-3">
          <h2 className="text-base font-semibold">Spending over time</h2>
          <p className="mb-4 mt-0.5 text-sm text-muted">How much you spent in the selected period.</p>
          {loading ? <div className="skeleton h-64" /> : <SpendingTrend data={data.series} />}
        </Card>
        <Card className="p-6 lg:col-span-2">
          <h2 className="text-base font-semibold">By category</h2>
          <p className="mb-4 mt-0.5 text-sm text-muted">Where your money went.</p>
          {loading ? <div className="skeleton h-52" /> : <CategoryDonut data={data.cats} total={data.spent} />}
        </Card>
      </section>

      {/* Recent */}
      <Card>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-base font-semibold">Recent transactions</h2>
          <Link to="/transactions" className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <TransactionList items={data.recent} loading={loading} />
      </Card>
    </div>
  );
}
