import { ArrowDownLeft, ArrowUpRight, Scale } from 'lucide-react';
import { cn, formatMoney, formatMoneyShort } from '@/shared/utils';
import type { MonthNet as Net } from '@/shared/analytics';

/** Money in, money out and what was left: how the month changed what the user is worth. */
export default function MonthNet({ name, now, before, prevName, isNow }: {
  name: string; now: Net; before: Net; prevName: string; isNow: boolean;
}) {
  const ahead = now.net >= 0;
  const change = now.net - before.net;
  const hasBefore = before.moneyIn > 0 || before.spent > 0;

  const tiles = [
    { label: 'Money in', value: formatMoney(now.moneyIn), icon: ArrowDownLeft, tone: 'text-success', chip: 'bg-success-soft text-success' },
    { label: 'Spent', value: formatMoney(now.spent), icon: ArrowUpRight, tone: 'text-fg', chip: 'bg-brand-soft text-brand' },
    {
      label: ahead ? 'Added to your net worth' : 'Taken from your net worth',
      value: `${ahead ? '+' : '−'}${formatMoney(Math.abs(now.net))}`,
      icon: Scale, tone: ahead ? 'text-success' : 'text-danger', chip: ahead ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger',
    },
  ];

  return (
    <section aria-labelledby="net" className="space-y-5">
      <div>
        <h2 id="net" className="text-2xl font-bold tracking-tight">How {name} changed your net worth</h2>
        <p className="mt-1 max-w-2xl text-pretty text-[15px] text-muted">
          Money you received minus what you spent{isNow ? ' so far' : ''}. Refunds are already taken off spending.
          {hasBefore && (Math.abs(change) < 1
            ? <> That’s about the same as {isNow ? `at this point in ${prevName}` : prevName}.</>
            : <> That’s {formatMoneyShort(Math.abs(change))} {change > 0 ? 'better' : 'worse'} than {isNow ? `at this point in ${prevName}` : prevName}.</>)}
        </p>
      </div>
      {now.moneyIn === 0 && now.spent === 0 ? (
        <p className="text-muted">Nothing recorded for {name} yet. Add a paycheck as income to see what you keep.</p>
      ) : (
        <dl className="grid gap-3 sm:grid-cols-3">
          {tiles.map(({ label, value, icon: Icon, tone, chip }) => (
            <div key={label} className="rounded-lg border border-line bg-surface p-4">
              <dt className="flex items-center gap-2 text-sm font-medium text-muted">
                <span className={cn('grid h-7 w-7 place-items-center rounded-md', chip)}><Icon className="h-4 w-4" aria-hidden /></span>
                {label}
              </dt>
              <dd className={cn('mt-2 text-2xl font-extrabold tabular-nums tracking-tight', tone)}>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {now.moneyIn === 0 && now.spent > 0 && (
        <p className="text-sm text-muted">No income recorded for {name}. Add your paychecks as income so this shows what you really kept.</p>
      )}
    </section>
  );
}
