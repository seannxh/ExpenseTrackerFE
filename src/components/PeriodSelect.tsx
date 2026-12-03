import { PERIODS, type PeriodKey } from '../lib/analytics';
import { cn } from '../lib/utils';

/** Segmented control on desktop, native select on small screens. */
export default function PeriodSelect({ value, onChange }: { value: PeriodKey; onChange: (k: PeriodKey) => void }) {
  return (
    <>
      <div role="tablist" aria-label="Time period" className="hidden rounded-lg border border-line bg-surface p-1 sm:inline-flex">
        {PERIODS.map((p) => (
          <button
            key={p.key} role="tab" aria-selected={value === p.key} onClick={() => onChange(p.key)}
            className={cn('rounded-md px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer',
              value === p.key ? 'bg-brand-soft text-brand' : 'text-muted hover:text-fg')}
          >
            {p.label}
          </button>
        ))}
      </div>
      <select
        aria-label="Time period" value={value} onChange={(e) => onChange(e.target.value as PeriodKey)}
        className="h-10 rounded-lg border border-line bg-surface px-3 text-sm sm:hidden"
      >
        {PERIODS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
      </select>
    </>
  );
}
