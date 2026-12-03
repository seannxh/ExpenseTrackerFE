import { Pencil, Receipt, Trash2 } from 'lucide-react';
import { Badge, Button, Skeleton } from './ui';
import { useExpenses } from '../lib/expenses-context';
import { categoryMeta, formatDate, formatMoney } from '../lib/utils';
import type { Expense } from '../services/expenseService';

export default function TransactionList({ items, loading, emptyHint }: {
  items: Expense[]; loading?: boolean; emptyHint?: string;
}) {
  const { openEdit, askDelete, openAdd } = useExpenses();

  if (loading) {
    return (
      <div className="divide-y divide-line">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-5 py-4">
            <Skeleton className="h-10 w-10 rounded-xl" />
            <div className="flex-1 space-y-2"><Skeleton className="h-3.5 w-40" /><Skeleton className="h-3 w-24" /></div>
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center px-6 py-14 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-soft text-brand"><Receipt className="h-6 w-6" /></span>
        <p className="mt-4 font-medium">No expenses here yet</p>
        <p className="mt-1 max-w-xs text-sm text-muted">{emptyHint ?? 'Add your first expense to start seeing insights.'}</p>
        <Button className="mt-5" onClick={openAdd}>Add expense</Button>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-line">
      {items.map((e) => {
        const { icon: Icon, color } = categoryMeta(e.category);
        return (
          <li key={e.id ?? `${e.date}-${e.title}-${e.amount}`} className="group flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-surface-2/60">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
              style={{ background: `color-mix(in srgb, ${color} 15%, transparent)`, color }}>
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{e.title?.trim() || 'Untitled'}</p>
              <p className="mt-0.5 text-xs text-muted">{formatDate(e.date)}</p>
            </div>
            <div className="hidden sm:block"><Badge color={color}>{e.category}</Badge></div>
            <p className="w-24 text-right text-sm font-semibold tabular-nums">−{formatMoney(e.amount)}</p>
            <div className="flex gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
              <button onClick={() => openEdit(e)} aria-label={`Edit ${e.title}`}
                className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-fg cursor-pointer"><Pencil className="h-4 w-4" /></button>
              <button onClick={() => askDelete(e)} aria-label={`Delete ${e.title}`}
                className="rounded-lg p-2 text-muted hover:bg-danger-soft hover:text-danger cursor-pointer"><Trash2 className="h-4 w-4" /></button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
