import type { CSSProperties } from 'react';
import { Camera, FileUp, MessageCircle, PenLine } from 'lucide-react';
import { sumMoney } from '@/shared/money';
import { cn, formatMoney } from '@/shared/utils';
import { useSeen } from './useSeen';

const TAKE_HOME = 3400;
const ENTRIES = [
  { title: 'Gas station', amount: 41.02, how: 'Typed in', icon: PenLine },
  { title: 'Lunch', amount: 12, how: 'Told the assistant', icon: MessageCircle },
  { title: 'Round Table Coffee', amount: 18.6, how: 'Photo of the receipt', icon: Camera },
  { title: 'Corner Market', amount: 54.18, how: 'Statement file from the bank', icon: FileUp },
];
const after = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

/** A month in four lines: pay at the top, one purchase for each way of adding it, and what's left. */
export default function WaysInDemo() {
  const { ref, seen } = useSeen<HTMLDivElement>();
  return (
    <div ref={ref} className={cn('rounded-xl border border-line bg-surface-2 p-6 tabular-nums sm:p-8', seen && 'is-in')}>
      <p className="flex items-baseline justify-between gap-4 border-b-2 border-brand pb-4 text-lg font-bold"><span>Take-home pay</span><span>{formatMoney(TAKE_HOME)}</span></p>
      <ul>
        {ENTRIES.map(({ title, amount, how, icon: Icon }, i) => (
          <li key={title} className="read-in flex items-center gap-4 border-b border-line py-4" style={after(300 + i * 350)}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-brand-soft text-brand"><Icon className="h-5 w-5" aria-hidden /></span>
            <span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span><span className="block text-sm text-muted">{how}</span></span>
            <span className="font-semibold">−{formatMoney(amount)}</span>
          </li>
        ))}
      </ul>
      <p className="read-in flex items-baseline justify-between gap-4 pt-5" style={after(300 + ENTRIES.length * 350)}>
        <span className="text-lg font-bold">Still yours to spend</span>
        <span className="text-3xl font-extrabold tracking-tight sm:text-4xl">{formatMoney(TAKE_HOME - sumMoney(ENTRIES, (e) => e.amount))}</span>
      </p>
    </div>
  );
}
