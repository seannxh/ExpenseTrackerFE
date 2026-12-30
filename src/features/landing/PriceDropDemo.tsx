import { useState } from 'react';
import { Headphones } from 'lucide-react';
import { claimLine } from '@/features/pricewatch/claimText';
import type { WatchedItem } from '@/features/pricewatch/watchService';
import { cn, formatDate, formatMoney, toISODate } from '@/shared/utils';

const PAID = 199.99;
const PRICES = [199.99, 179.99, 149.99];
/** Two of the stores the app has rules for: one refunds a price drop, the other only takes returns. */
const STORES = [
  { name: 'Target', how: 'PRICE_ADJUST', days: 14 },
  { name: 'Amazon', how: 'RETURN', days: 30 },
] as const;
const day = (fromToday: number) => toISODate(new Date(Date.now() + fromToday * 86_400_000));

function Choices<T extends string | number>({ label, options, value, show, onPick }: { label: string; options: readonly T[]; value: T; show: (o: T) => string; onPick: (o: T) => void }) {
  return (
    <div role="group" aria-label={label}>
      <p className="text-sm text-muted">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o} type="button" aria-pressed={o === value} onClick={() => onPick(o)}
            className={cn('h-11 rounded-md border px-4 text-sm font-semibold tabular-nums cursor-pointer', o === value ? 'border-brand bg-brand-soft' : 'border-line bg-bg hover:border-muted')}>{show(o)}</button>
        ))}
      </div>
    </div>
  );
}

/** A watched purchase. Pick a store and today's price, and the app's own advice changes with them. */
export default function PriceDropDemo() {
  const [store, setStore] = useState<string>('Target');
  const [now, setNow] = useState(149.99);
  const rule = STORES.find((s) => s.name === store)!;
  const boughtOn = day(-5);
  const claimBy = day(rule.days - 5);
  const savings = Math.round((PAID - now) * 100) / 100;
  const item: WatchedItem = {
    id: 0, expenseId: null, name: 'Headphones', store, pricePaid: PAID, purchasedOn: boughtOn, returnBy: null, priceAdjustBy: null,
    lowestSeenPrice: now, claimBy, claimHow: rule.how, savings, claimable: savings > 0,
  };
  return (
    <div className="rounded-xl border border-line bg-surface-2 p-6 sm:p-8">
      <div className="flex items-center gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-brand text-brand-fg"><Headphones className="h-7 w-7" aria-hidden /></span>
        <div><p className="text-lg font-bold">Headphones</p><p className="text-[15px] text-muted">{store}, paid {formatMoney(PAID)} on {formatDate(boughtOn)}</p></div>
      </div>
      <div className="mt-6 min-h-24 rounded-lg bg-bg p-5" aria-live="polite">
        <p className="text-3xl font-extrabold tracking-tight tabular-nums">{savings > 0 ? `${formatMoney(savings)} to get back` : 'No drop yet'}</p>
        <p className={cn('mt-1.5', savings > 0 ? 'font-semibold text-brand' : 'text-muted')}>{claimLine(item)}</p>
      </div>
      <div className="mt-6 grid gap-5 sm:grid-cols-[auto_1fr] sm:gap-10">
        <Choices label="Bought at" options={STORES.map((s) => s.name)} value={store} show={String} onPick={setStore} />
        <Choices label="Price you see today" options={PRICES} value={now} show={formatMoney} onPick={setNow} />
      </div>
    </div>
  );
}
