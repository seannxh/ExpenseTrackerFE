import { ArrowDownLeft, Pencil, Trash2, Undo2 } from 'lucide-react';
import { Button, Skeleton } from '@/shared/ui';
import { useExpenses } from './expenses-context';
import { categoryMeta, cn, familyColor, formatDate, formatMoney, parseDate, toISODate } from '@/shared/utils';
import { sum } from '@/shared/analytics';
import { isIncome, isMoneyIn, type Expense } from './expenseService';
import { EmptyLedgerArt } from '@/shared/Illustrations';

const dayLabel = (iso: string) => {
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (iso === toISODate(today)) return 'Today';
  if (iso === toISODate(yesterday)) return 'Yesterday';
  return parseDate(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
};

/** The ledger. Grouped by day with a day total, or flat when sorted by amount. */
export default function TransactionList({ items, loading, emptyHint, byDay = true, evidence = false }: {
  items: Expense[]; loading?: boolean; emptyHint?: string; byDay?: boolean; evidence?: boolean;
}) {
  const { openEdit, askDelete, openAdd } = useExpenses();

  if (loading) {
    return (
      <div className="space-y-5 py-4" aria-label="Loading expenses">
        {Array.from({ length: 5 }).map((_, i) => <div key={i} className="flex justify-between"><Skeleton className="h-5 w-48" /><Skeleton className="h-5 w-20" /></div>)}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4 rounded-lg bg-surface-2 px-6 py-10">
        <EmptyLedgerArt className="h-24 w-auto shrink-0" />
        <div>
        <p className="text-lg font-semibold">No expenses here</p>
        <p className="mb-5 mt-1 max-w-sm text-muted">{emptyHint ?? 'Add one yourself, or tell the assistant what you spent.'}</p>
        <Button onClick={openAdd}>Add expense</Button>
        </div>
      </div>
    );
  }

  const groups = new Map<string, Expense[]>();
  for (const e of items) {
    const k = byDay ? e.date.slice(0, 10) : '';
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }

  return (
    <div className={byDay ? 'space-y-6' : ''}>
      {[...groups].map(([day, rows]) => (
        <section key={day} aria-label={day ? dayLabel(day) : 'Expenses'}>
          {day && (
            <h3 className="flex justify-between border-b-2 border-brand pb-1.5 text-sm font-semibold">
              <span>{dayLabel(day)}</span>
              {rows.length > 1 && <span className="pr-[92px] font-normal tabular-nums text-muted">{formatMoney(sum(rows))}</span>}
            </h3>
          )}
          <ul>
            {rows.map((e) => {
              const { icon: Icon, family } = categoryMeta(e.category);
              const moneyIn = isMoneyIn(e);
              const income = isIncome(e);
              const MoneyIcon = income ? ArrowDownLeft : Undo2;
              return (
                <li key={e.id ?? `${e.date}-${e.title}-${e.amount}`}
                  className={cn('flex min-h-14 items-center gap-3 border-b border-line', evidence ? 'row-mark pl-1' : 'hover:bg-surface-2')}>
                  {moneyIn
                    ? <span className="ml-1 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-success-soft text-success"><MoneyIcon className="h-[18px] w-[18px]" aria-hidden /></span>
                    : <span className="ml-1 grid h-8 w-8 shrink-0 place-items-center rounded-md text-white" style={{ background: familyColor(family) }}><Icon className="h-[18px] w-[18px]" aria-hidden /></span>}
                  <div className="min-w-0 flex-1 py-2 sm:flex sm:items-baseline sm:gap-3">
                    <p className="truncate font-medium sm:flex-1">{e.title?.trim() || 'Untitled'}</p>
                    <p className={cn('truncate text-sm sm:w-40', evidence ? 'text-fg' : 'text-muted')}>{income ? `Income, ${e.category}` : moneyIn ? `Refund, ${e.category}` : e.category}{!byDay && <span className="sm:block">, {formatDate(e.date)}</span>}</p>
                  </div>
                  <p className={cn('min-w-20 text-right font-semibold sm:min-w-24 tabular-nums', moneyIn && 'text-success')}>
                    {moneyIn ? <><span aria-hidden>+</span><span className="sr-only">{income ? 'Received ' : 'Refund of '}</span>{formatMoney(e.amount)}</> : formatMoney(e.amount)}
                  </p>
                  <div className="flex shrink-0">
                    <button onClick={() => openEdit(e)} aria-label={`Edit ${e.title}`} className="grid h-11 w-10 place-items-center rounded-md opacity-65 hover:opacity-100 cursor-pointer"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => askDelete(e)} aria-label={`Delete ${e.title}`} className="grid h-11 w-10 place-items-center rounded-md opacity-65 hover:opacity-100 cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
