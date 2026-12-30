import type { CSSProperties } from 'react';
import { categoryMeta, cn, familyColor, formatDate, formatMoney, toISODate } from '@/shared/utils';
import { useSeen } from './useSeen';

const DAYS = 30;
const RENEWALS = [
  { title: 'Film streaming', amount: 15.99, category: 'Subscriptions', inDays: 2 },
  { title: 'Climbing gym', amount: 62, category: 'Gym', inDays: 11 },
  { title: 'Music streaming', amount: 10.99, category: 'Subscriptions', inDays: 19 },
];
const after = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

/** The next 30 days as a row of marks, with the charges expected in them. */
export default function RenewalsDemo() {
  const { ref, seen } = useSeen<HTMLDivElement>();
  const on = (days: number) => toISODate(new Date(Date.now() + days * 86_400_000));
  return (
    <div ref={ref} className={cn('rounded-xl border border-line bg-bg p-5 sm:p-6', seen && 'is-in')}>
      <div className="flex items-end justify-between" aria-hidden>
        {Array.from({ length: DAYS }, (_, day) => {
          const due = RENEWALS.findIndex((r) => r.inDays === day);
          return due < 0
            ? <span key={day} className="h-3 w-[3px] rounded-full bg-line" />
            : <span key={day} className="read-in h-12 w-2 rounded-full" style={{ ...after(300 + due * 300), background: familyColor(categoryMeta(RENEWALS[due].category).family) }} />;
        })}
      </div>
      <p className="mt-2 flex justify-between text-sm text-muted" aria-hidden><span>Today</span><span>{DAYS} days</span></p>
      <ul className="mt-3">
        {RENEWALS.map((r, i) => (
          <li key={r.title} className="read-in flex items-center justify-between gap-4 border-t border-line py-3" style={after(300 + i * 300)}>
            <span><span className="block font-semibold">{r.title}</span><span className="block text-sm text-muted">Expected {formatDate(on(r.inDays))}</span></span>
            <span className="font-semibold tabular-nums">{formatMoney(r.amount)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
