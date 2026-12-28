import { ArrowDownLeft, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/shared/ui';
import { useExpenses } from '@/features/expenses/expenses-context';
import { formatDate, formatMoney } from '@/shared/utils';
import type { MoneyIn } from './moneyInService';

export default function MoneyInList({ items, emptyHint }: { items: MoneyIn[]; emptyHint?: string }) {
  const { openAdd, openEditMoneyIn, askDeleteMoneyIn } = useExpenses();
  if (!items.length) {
    return (
      <div className="rounded-lg bg-surface-2 px-6 py-10">
        <p className="text-lg font-semibold">No money in here</p>
        <p className="mb-5 mt-1 max-w-sm text-muted">{emptyHint ?? 'Pay and deposits arrive from a connected bank, or you can add them yourself.'}</p>
        <Button onClick={() => openAdd('in')}>Add money in</Button>
      </div>
    );
  }
  return (
    <ul className="border-t-2 border-hero">
      {items.map((m) => (
        <li key={m.id} className="flex min-h-14 items-center gap-3 border-b border-line hover:bg-surface-2">
          <span className="ml-1 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-success-soft text-success"><ArrowDownLeft className="h-[18px] w-[18px]" aria-hidden /></span>
          <div className="min-w-0 flex-1 py-2 sm:flex sm:items-baseline sm:gap-3">
            <p className="truncate font-medium sm:flex-1">{m.title}</p>
            <p className="truncate text-sm text-muted sm:w-44">{m.kind}, {formatDate(m.date)}</p>
          </div>
          <p className="min-w-20 text-right font-semibold tabular-nums text-success sm:min-w-24">+{formatMoney(m.amount)}</p>
          <div className="flex shrink-0">
            <button onClick={() => openEditMoneyIn(m)} aria-label={`Edit ${m.title}`} className="grid h-11 w-10 place-items-center rounded-md opacity-65 hover:opacity-100 cursor-pointer"><Pencil className="h-4 w-4" /></button>
            <button onClick={() => askDeleteMoneyIn(m)} aria-label={`Delete ${m.title}`} className="grid h-11 w-10 place-items-center rounded-md opacity-65 hover:opacity-100 cursor-pointer"><Trash2 className="h-4 w-4" /></button>
          </div>
        </li>
      ))}
    </ul>
  );
}
