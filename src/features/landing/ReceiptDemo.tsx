import type { CSSProperties } from 'react';
import { CircleCheck } from 'lucide-react';
import { cn } from '@/shared/utils';
import coffee from './images/coffee-900.webp';
import { useSeen } from './useSeen';

const FOUND = [['Store', 'Round Table Coffee'], ['Amount', '$18.60'], ['Category', 'Dining Out'], ['Date', 'Today']];
const after = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

/** A made-up receipt on a café table, and what the scanner takes from it. */
export default function ReceiptDemo() {
  const { ref, seen } = useSeen<HTMLDivElement>();
  return (
    <div ref={ref} className={cn('relative pb-24', seen && 'is-in')}>
      <img src={coffee} width={900} height={700} loading="lazy" alt="Eight cups of coffee around a wooden table, seen from above" className="aspect-[4/5] w-full rounded-xl object-cover sm:aspect-[9/7]" />
      <div aria-hidden className="absolute left-1/2 top-[8%] w-44 -translate-x-1/2 -rotate-3 overflow-hidden bg-[#fffdf7] px-4 py-5 font-mono text-[11px] leading-5 text-[#2b1d13] shadow-xl shadow-black/40 sm:top-[10%] sm:w-48">
        <p className="text-center text-xs font-bold">ROUND TABLE COFFEE</p>
        <p className="mb-2 border-b border-dashed border-current pb-2 text-center">Table 8</p>
        {[['2 Flat white', '9.00'], ['1 Filter', '3.60'], ['1 Mocha', '6.00']].map(([item, price]) => <p key={item} className="flex justify-between"><span>{item}</span><span>{price}</span></p>)}
        <p className="mt-2 flex justify-between border-t border-dashed border-current pt-2 text-xs font-bold"><span>TOTAL</span><span>18.60</span></p>
        <span className="scan-beam" />
      </div>
      <div className="absolute bottom-0 left-4 right-4 rounded-xl border border-line bg-bg p-5 shadow-2xl shadow-black/25 sm:left-auto sm:right-6 sm:w-80">
        <dl className="space-y-2 text-[15px]">
          {FOUND.map(([label, value], i) => (
            <div key={label} className="read-in flex justify-between gap-4" style={after(1100 + i * 220)}><dt className="text-muted">{label}</dt><dd className="font-semibold">{value}</dd></div>
          ))}
        </dl>
        <p className="read-in mt-4 flex items-center gap-2 border-t border-line pt-4 text-[15px] font-semibold text-success" style={after(2200)}><CircleCheck className="h-5 w-5" aria-hidden /> Saved Round Table Coffee, $18.60</p>
      </div>
    </div>
  );
}
