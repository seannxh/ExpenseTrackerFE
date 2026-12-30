import { useState } from 'react';
import { budgetStatus } from '@/features/assistant/insights';
import { monthKey } from '@/shared/analytics';
import { categoryMeta, cn, familyColor, formatMoney, toISODate } from '@/shared/utils';

const LIMIT = 400;
const CATEGORY = 'Dining Out';

/** A budget to push around. It uses the same check the app runs, so the warnings are the real ones. */
export default function BudgetDemo() {
  const [spent, setSpent] = useState(335);
  const now = new Date();
  const [status] = budgetStatus([{ id: 1, title: 'Sample', amount: spent, category: CATEGORY, date: toISODate(now) }], [{ category: CATEGORY, amount: LIMIT }], monthKey(now), now);
  const over = status.level === 100;

  return (
    <div className="rounded-xl border border-line bg-surface-2 p-6 sm:p-8">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-lg font-bold">{CATEGORY}</p>
        <p className="tabular-nums text-muted">{formatMoney(spent)} of {formatMoney(LIMIT)}</p>
      </div>
      <div className="relative mt-4">
        <div className="h-4 overflow-hidden rounded-full bg-bg">
          <div className="h-full rounded-full transition-[width,background-color] duration-300" style={{ width: `${Math.min(100, (spent / LIMIT) * 100)}%`, background: over ? 'var(--danger)' : familyColor(categoryMeta(CATEGORY).family) }} />
        </div>
        <span className="absolute -top-1 left-[80%] h-6 w-[3px] bg-fg" aria-hidden />
        <p className="mt-2 pl-[80%] text-sm text-muted" aria-hidden><span className="-ml-3">80%</span></p>
      </div>

      <div className={cn('mt-5 min-h-28 rounded-lg p-5 transition-colors duration-300', over ? 'bg-danger-soft' : status.level === 80 ? 'bg-(--mark)' : 'bg-bg')} aria-live="polite">
        <p className="font-semibold">{status.level ? status.text : 'Nothing to flag yet'}</p>
        <p className={cn('mt-1 text-[15px]', status.level ? 'text-fg' : 'text-muted')}>{status.detail}</p>
      </div>

      <label className="mt-6 block text-sm font-medium">Spent on dining out so far
        <input type="range" min={0} max={500} step={5} value={spent} onChange={(e) => setSpent(Number(e.target.value))} aria-valuetext={formatMoney(spent)} className="mt-2 block h-8 w-full cursor-pointer accent-(--brand)" />
      </label>
    </div>
  );
}
