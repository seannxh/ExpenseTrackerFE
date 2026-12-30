import { useState } from 'react';
import GoalArt from '@/features/profile/GoalArt';
import { countdownText } from '@/features/profile/goalText';
import { formatMoney } from '@/shared/utils';

const TARGET = 2400;
const SAVED = 900;

/** One goal and a slider for how much gets saved. The countdown is worded by the app itself. */
export default function GoalDemo() {
  const [monthly, setMonthly] = useState(250);
  const percent = Math.floor((SAVED / TARGET) * 100);
  const daysToGo = Math.ceil(((TARGET - SAVED) * 30) / monthly);
  return (
    <div className="rounded-xl border border-line bg-bg p-5 sm:p-6">
      <div className="flex gap-4">
        <GoalArt imageUrl="preset:trip" title="A plane" className="h-24 w-24 shrink-0 rounded-lg" />
        <div className="min-w-0 flex-1">
          <p className="flex justify-between gap-2 text-lg font-bold"><span>Trip to Portugal</span><span className="tabular-nums">{percent}%</span></p>
          <p className="text-[15px] text-muted tabular-nums">{formatMoney(SAVED)} of {formatMoney(TARGET)}</p>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-linear-to-r from-brand to-(--mark-edge)" style={{ width: `${percent}%` }} /></div>
        </div>
      </div>
      <p className="mt-5 min-h-12 font-semibold" aria-live="polite">{countdownText({ id: 0, title: '', targetAmount: TARGET, savedAmount: SAVED, imageUrl: null, percent, daysToGo, achievedAt: null })}</p>
      <label className="mt-3 block text-sm font-medium">
        <span className="flex justify-between"><span>Saved each month</span><span className="tabular-nums">{formatMoney(monthly)}</span></span>
        <input type="range" min={50} max={1500} step={50} value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} aria-valuetext={formatMoney(monthly)} className="mt-2 block h-8 w-full cursor-pointer accent-(--brand)" />
      </label>
    </div>
  );
}
