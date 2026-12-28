import { useState, type FormEvent } from 'react';
import { Pencil } from 'lucide-react';
import { Button } from '@/shared/ui';
import { useExpenses } from '@/features/expenses/expenses-context';
import { CATEGORIES, categoryMeta, familyColor, formatMoney } from '@/shared/utils';
import { addMoney } from '@/shared/money';

/** Monthly limits, measured against the month being viewed. */
export default function Budgets({ spent }: { spent: Map<string, number> }) {
  const { budgets, setBudget } = useExpenses();
  const [form, setForm] = useState<{ category: string; amount: string; editing: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const free = CATEGORIES.filter((c) => !budgets.some((b) => b.category === c));
  const suggested = [...spent].sort((a, b) => b[1] - a[1]).find(([c]) => free.includes(c) && !['Rent', 'Mortgage'].includes(c))?.[0] ?? free[0];
  const n = Number(form?.amount);
  const ok = !!form?.amount && Number.isFinite(n) && n > 0;

  const save = async (amount: number) => {
    if (!form) return;
    setBusy(true);
    if (await setBudget(form.category, amount)) setForm(null);
    setBusy(false);
  };
  const submit = (e: FormEvent) => { e.preventDefault(); if (ok) save(n); };

  return (
    <section aria-labelledby="budgets">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="budgets" className="text-2xl font-bold tracking-tight">Budgets</h2>
          {!budgets.length && <p className="mt-1 text-pretty text-[15px] text-muted">Pick a category and a monthly limit. You’ll hear from Ledgerly at 80% and again if you go over.</p>}
        </div>
        {!form && free.length > 0 && <Button variant="secondary" onClick={() => setForm({ category: suggested, amount: '', editing: false })}>Add a budget</Button>}
      </div>
      {form && (
        <form onSubmit={submit} className="mt-5 flex flex-wrap items-end gap-3 rounded-lg bg-surface-2 p-4">
          <label className="text-sm font-medium">Category
            <select value={form.category} disabled={form.editing} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-1 block h-11 rounded-md border border-line bg-surface px-3 text-base">
              {(form.editing ? [form.category] : free).map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">Monthly limit
            <input autoFocus inputMode="decimal" autoComplete="off" value={form.amount} placeholder="200" onChange={(e) => setForm({ ...form, amount: e.target.value })} className="mt-1 block h-11 w-32 rounded-md border border-line bg-surface px-3 text-base" />
          </label>
          <Button type="submit" disabled={!ok} loading={busy}>Save</Button>
          <Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button>
          {form.editing && <Button variant="ghost" className="text-danger" disabled={busy} onClick={() => save(0)}>Remove</Button>}
        </form>
      )}
      {budgets.length > 0 && (
        <ul className="mt-5 grid gap-x-14 gap-y-6 md:grid-cols-2">
          {budgets.map((b) => {
            const used = spent.get(b.category) ?? 0;
            const left = addMoney(b.amount, -used);
            return (
              <li key={b.category}>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold">{b.category}</span>
                  <button onClick={() => setForm({ category: b.category, amount: String(b.amount), editing: true })} aria-label={`Edit the ${b.category} budget`} className="-mr-3 grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg cursor-pointer"><Pencil className="h-4 w-4" /></button>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label={`${b.category} budget used`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round((used / b.amount) * 100))}>
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, (used / b.amount) * 100)}%`, background: left < 0 ? 'var(--danger)' : familyColor(categoryMeta(b.category).family) }} />
                </div>
                <p className="mt-2 text-[15px] text-muted tabular-nums">
                  {formatMoney(used)} of {formatMoney(b.amount)}, <span className={left < 0 ? 'font-semibold text-danger' : 'font-semibold text-fg'}>{left < 0 ? `${formatMoney(-left)} over` : `${formatMoney(left)} left`}</span>
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
