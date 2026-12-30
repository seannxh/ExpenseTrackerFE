import { useState } from 'react';
import { assetType, isDebtType, netWorthOf } from '@/features/profile/assets';
import type { Asset } from '@/features/profile/profileService';
import { sumMoney } from '@/shared/money';
import { cn, formatMoney } from '@/shared/utils';

const HOLDINGS: (Pick<Asset, 'type' | 'name' | 'value'> & { loanBalance?: number })[] = [
  { type: 'CASH', name: 'Savings', value: 8200 },
  { type: 'RETIREMENT', name: 'Roth IRA', value: 14350 },
  { type: 'VEHICLE', name: 'Car', value: 21000, loanBalance: 9400 },
  { type: 'HOME', name: 'Home', value: 262000, loanBalance: 214000 },
  { type: 'CRYPTO', name: 'Bitcoin', value: 1900 },
  { type: 'CREDIT_CARD', name: 'Credit card', value: 1250 },
];

/** A sample person's money: switch things on and off, and the total follows. Adds up the way the app does. */
export default function NetWorthDemo() {
  const [on, setOn] = useState(() => new Set(['Savings', 'Roth IRA', 'Car', 'Credit card']));
  const chosen = HOLDINGS.filter((h) => on.has(h.name));
  const owned = sumMoney(chosen, (h) => (isDebtType(h.type) ? 0 : h.value));
  const owed = sumMoney(chosen, (h) => (isDebtType(h.type) ? h.value : h.loanBalance ?? 0));
  const longest = Math.max(owned, owed, 1);

  const flip = (name: string) => setOn((was) => {
    const next = new Set(was);
    if (!next.delete(name)) next.add(name);
    return next;
  });

  return (
    <div className="rounded-xl border border-line bg-bg p-6 sm:p-8">
      <p className="text-muted">Net worth</p>
      <p className="mt-1 text-4xl font-extrabold tracking-tight tabular-nums sm:text-5xl" aria-live="polite">{formatMoney(netWorthOf(chosen))}</p>
      <div className="mt-6 space-y-4">
        {[['Owned', owned, 'var(--success)'], ['Owed', owed, 'var(--danger)']].map(([label, amount, color]) => (
          <div key={label}>
            <p className="flex justify-between text-[15px] tabular-nums"><span className="text-muted">{label}</span><span className="font-semibold">{formatMoney(amount as number)}</span></p>
            <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${((amount as number) / longest) * 100}%`, background: color as string }} />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-7 text-sm text-muted">Sample numbers. Tap to add or take away.</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {HOLDINGS.map((h) => {
          const { icon: Icon } = assetType(h.type);
          const active = on.has(h.name);
          return (
            <button key={h.name} type="button" aria-pressed={active} onClick={() => flip(h.name)}
              className={cn('flex min-h-14 items-center gap-2.5 rounded-md border px-3 py-2 text-left cursor-pointer transition-colors', active ? 'border-brand bg-brand-soft' : 'border-line text-muted hover:border-muted')}>
              <Icon className={cn('h-5 w-5 shrink-0', active && 'text-brand')} aria-hidden />
              <span className="min-w-0 text-sm leading-tight"><span className="block font-semibold">{h.name}</span>{h.loanBalance ? <span className="text-xs text-muted">with a loan</span> : null}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
