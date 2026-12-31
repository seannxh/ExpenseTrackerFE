import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera } from 'lucide-react';
import { Button } from '@/shared/ui';
import { PageLoader } from '@/shared/PageLoader';
import { CategoryBars, FamilyBar, MonthStrip, PaceChart } from './Charts';
import Budgets from '@/features/budgets/Budgets';
import { ReceiptButton } from '@/features/expenses/ReceiptButton';
import TransactionList from '@/features/expenses/TransactionList';
import { useExpenses } from '@/features/expenses/expenses-context';
import { byCategory, byFamily, daysIn, inMonth, lastCountedDay, monthKey, monthName, monthNet, pace, shiftMonth, sum } from '@/shared/analytics';
import MonthNet from './MonthNet';
import { formatMoney, formatMoneyShort } from '@/shared/utils';

function TakeHome() {
  const { takeHome, setTakeHome } = useExpenses();
  const [draft, setDraft] = useState<string | null>(null);
  if (draft === null) {
    return (
      <button onClick={() => setDraft(takeHome ? String(takeHome) : '')} className="font-semibold text-fg underline decoration-muted underline-offset-4 hover:decoration-fg cursor-pointer">
        {takeHome > 0 ? `${formatMoney(takeHome)} take-home` : 'Set your monthly take-home'}
      </button>
    );
  }
  const n = Number(draft);
  const ok = draft !== '' && Number.isFinite(n) && n >= 0;
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (ok) { setTakeHome(n); setDraft(null); } }} className="inline-flex items-center gap-2">
      <input autoFocus inputMode="decimal" name="take-home" autoComplete="off" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setDraft(null)}
        aria-label="Monthly take-home in dollars" className="h-11 w-28 rounded-md border border-line bg-surface px-3 text-base text-fg" />
      <Button type="submit" disabled={!ok}>Save</Button>
    </form>
  );
}

export default function OverviewPage() {
  const { expenses, loading, error, reload, takeHome, marks, setMarks, savedAt, scan, scanning } = useExpenses();
  const thisMonth = monthKey(new Date());
  const [month, setMonth] = useState(thisMonth);
  const ledger = useRef<HTMLElement>(null);

  const d = useMemo(() => {
    const day = lastCountedDay(month);
    const prev = shiftMonth(month, -1);
    const rows = inMonth(expenses, month, day);
    const before = inMonth(expenses, prev, day);
    return {
      spent: sum(rows), before: sum(before), cats: byCategory(rows), families: byFamily(rows),
      catsBefore: new Map(byCategory(before).map((c) => [c.name, c.value])),
      pace: pace(expenses, month),
      months: Array.from({ length: 6 }, (_, i) => shiftMonth(thisMonth, i - 5)).map((key) => ({ key, value: sum(inMonth(expenses, key)) })),
      recent: rows.slice(0, 12),
      net: monthNet(expenses, month, day), netBefore: monthNet(expenses, prev, day),
    };
  }, [expenses, month, thisMonth]);

  // The assistant pointed at something: bring the rows into view.
  useEffect(() => {
    if (marks) ledger.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [marks]);

  const markedRows = useMemo(() => (marks ? expenses.filter((e) => e.id !== undefined && marks.ids.includes(e.id)) : []), [marks, expenses]);
  const name = monthName(month);
  const prevName = monthName(shiftMonth(month, -1));
  const left = takeHome - d.spent;
  const diff = d.spent - d.before;
  const isNow = month === thisMonth;
  const daysLeft = daysIn(month) - lastCountedDay(month) + 1; // counting today

  if (loading) return <PageLoader />;

  const showCategory = (cat: string) =>
    setMarks({ label: `${cat} in ${name}`, ids: inMonth(expenses, month, lastCountedDay(month)).filter((e) => e.category === cat).flatMap((e) => (e.id === undefined ? [] : [e.id])) });

  return (
    <div className="space-y-14">
      {savedAt && !error && (
        <p role="status" className="rounded-lg bg-surface-2 px-4 py-2 text-sm text-muted">
          Showing your numbers from {new Date(savedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} while the latest load.
        </p>
      )}
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-danger-soft px-4 py-3 text-danger">
          <span>{error}</span><Button size="sm" variant="secondary" onClick={reload}>Try again</Button>
        </div>
      )}

      <section aria-labelledby="headline" className="hero hero-bleed -mt-10 pb-10 pt-10">
        <h1 id="headline" className="tracking-tight">
          <span className={`block text-[clamp(3rem,9vw,5.25rem)] font-extrabold leading-none tracking-[-0.045em] tabular-nums ${takeHome > 0 && left < 0 ? 'text-danger' : ''}`}>
            {formatMoney(takeHome > 0 ? Math.abs(left) : d.spent)}
          </span>
          <span className="mt-3 block text-2xl font-semibold">
            {takeHome <= 0 ? `spent in ${name}` : left < 0 ? `over your take-home in ${name}` : isNow ? `still yours to spend in ${name}` : `left over at the end of ${name}`}
          </span>
        </h1>
        <p className="mt-4 max-w-2xl text-pretty text-[17px] leading-relaxed text-muted">
          {takeHome > 0 ? <>You’ve spent {formatMoney(d.spent)} of your <TakeHome /></> : <><TakeHome /> to see how much you have left to spend</>}
          {d.before > 0 && takeHome > 0 && (Math.abs(diff) < 1
            ? <>, the same as {isNow ? `at this point in ${prevName}` : `in ${prevName}`}</>
            : <>, which is {formatMoneyShort(Math.abs(diff))} {diff > 0 ? 'more' : 'less'} than {isNow ? `at this point in ${prevName}` : `in ${prevName}`}</>)}.
          {isNow && takeHome > 0 && left > 0 && daysLeft > 1 && <> Spread over the {daysLeft} days left, that’s about {formatMoneyShort(left / daysLeft)} a day.</>}
        </p>
        <ReceiptButton name="Snap a receipt" onPhoto={scan} disabled={scanning}
          className="mt-6 inline-flex h-12 items-center gap-2.5 rounded-md bg-brand px-5 font-semibold text-brand-fg shadow-sm transition-[background-color,transform] hover:bg-brand-hover active:scale-[0.97] max-sm:w-full max-sm:justify-center">
          <Camera className="h-5 w-5" aria-hidden /> Snap a receipt
        </ReceiptButton>
        <div className="mt-8"><PaceChart data={d.pace} month={month} takeHome={takeHome} /></div>
      </section>

      <MonthNet name={name} now={d.net} before={d.netBefore} prevName={prevName} isNow={isNow} />

      <section aria-labelledby="where" className="space-y-8">
        <div>
          <h2 id="where" className="text-2xl font-bold tracking-tight">Where your money went</h2>
          {d.families.length > 0 && <div className="mt-5"><FamilyBar data={d.families} /></div>}
        </div>
        <div className="grid gap-x-14 gap-y-12 md:grid-cols-[1.25fr_1fr]">
          <div>
            <h3 className="text-lg font-bold">Top categories</h3>
            <p className="mb-4 mt-1 text-pretty text-[15px] text-muted">The small line shows where each one stood {isNow ? `at this point in ${prevName}` : `in ${prevName}`}. Pick a category to see what’s in it.</p>
            {d.cats.length ? <CategoryBars data={d.cats.slice(0, 7)} before={d.catsBefore} onSelect={showCategory} /> : <p className="text-muted">You haven’t recorded any spending in {name} yet.</p>}
          </div>
          <div>
            <h3 className="text-lg font-bold">The last six months</h3>
            <p className="mb-4 mt-1 text-[15px] text-muted">Pick a month to look back at it.</p>
            <MonthStrip months={d.months} selected={month} onSelect={(m) => { setMonth(m); setMarks(null); }} />
          </div>
        </div>
      </section>

      <Budgets spent={new Map(d.cats.map((c) => [c.name, c.value]))} />

      <section ref={ledger} aria-labelledby="ledger" className="scroll-mt-24">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3" aria-live="polite">
          {marks ? (
            <>
              <div>
                <h2 id="ledger" className="text-2xl font-bold tracking-tight">{marks.label}</h2>
                <p className="mt-1 text-sm text-muted">{markedRows.length} expense{markedRows.length === 1 ? '' : 's'}, {formatMoney(sum(markedRows))}</p>
              </div>
              <Button variant="secondary" onClick={() => setMarks(null)}>Back to latest</Button>
            </>
          ) : (
            <>
              <h2 id="ledger" className="text-2xl font-bold tracking-tight">Latest transactions</h2>
              <Link to="/transactions" className="inline-flex min-h-11 items-center font-semibold underline decoration-muted underline-offset-4 hover:decoration-fg">See all transactions</Link>
            </>
          )}
        </div>
        <TransactionList items={marks ? markedRows : d.recent} evidence={marks?.evidence} />
      </section>
    </div>
  );
}
