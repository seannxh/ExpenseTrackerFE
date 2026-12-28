import { Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from 'recharts';
import { categoryMeta, FAMILIES, familyColor, formatMoney, formatMoneyShort, type Family } from '@/shared/utils';
import { monthName, shiftMonth, type CategoryTotal, type PacePoint } from '@/shared/analytics';

const tick = { fill: 'var(--muted)', fontSize: 13 };

/** Running total for the month against the month before, with take-home as the ceiling. */
export function PaceChart({ data, month, takeHome }: { data: PacePoint[]; month: string; takeHome: number }) {
  const cur = monthName(month);
  const prev = monthName(shiftMonth(month, -1));
  const top = Math.max(takeHome, ...data.map((d) => Math.max(d.current ?? 0, d.previous ?? 0)), 1);

  const step = [100, 250, 500, 1000, 2000, 5000, 10000, 50000, 100000].find((s) => top / s <= 4) ?? 1_000_000;
  const ticks = Array.from({ length: Math.ceil(top / step) + 1 }, (_, i) => i * step);

  const Tip = ({ active, payload, label }: TooltipProps<number, string>) => {
    if (!active || !payload?.length) return null;
    const p = payload[0].payload as PacePoint;
    return (
      <div className="rounded-md border border-line bg-surface px-3 py-2 text-sm">
        <p className="text-muted">By day {label}</p>
        {p.current != null && <p className="font-semibold tabular-nums">{cur} {formatMoney(p.current)}</p>}
        {p.previous != null && <p className="tabular-nums text-muted">{prev} {formatMoney(p.previous)}</p>}
      </div>
    );
  };

  return (
    <figure>
      <figcaption className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-2"><span className="h-[3px] w-5" style={{ background: 'var(--pace)' }} />{cur}</span>
        <span className="inline-flex items-center gap-2 text-muted"><span className="h-[2px] w-5 bg-muted/60" />{prev}</span>
        {takeHome > 0 && <span className="inline-flex items-center gap-2 text-muted"><span className="w-5 border-t-2 border-dashed border-muted" />Take-home, {formatMoneyShort(takeHome)}</span>}
      </figcaption>
      <div className="h-56 sm:h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <XAxis dataKey="day" tick={tick} tickLine={false} axisLine={{ stroke: 'var(--line)' }} ticks={[1, 8, 15, 22, 29]} />
            <YAxis tick={tick} tickLine={false} axisLine={false} tickFormatter={formatMoneyShort} width={58} domain={[0, ticks[ticks.length - 1]]} ticks={ticks} />
            <Tooltip content={<Tip />} cursor={{ stroke: 'var(--muted)' }} />
            {takeHome > 0 && <ReferenceLine y={takeHome} stroke="var(--muted)" strokeDasharray="5 5" />}
            <Line dataKey="previous" type="stepAfter" stroke="var(--muted)" strokeOpacity={0.6} strokeWidth={2} dot={false} isAnimationActive={false} />
            <Line dataKey="current" type="stepAfter" stroke="var(--pace)" strokeWidth={3} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

/** Six months side by side; each bar is a button that opens that month. */
export function MonthStrip({ months, selected, onSelect }: {
  months: { key: string; value: number }[]; selected: string; onSelect: (key: string) => void;
}) {
  const max = Math.max(...months.map((m) => m.value), 1);
  return (
    <div className="grid grid-cols-6 gap-2" role="group" aria-label="Choose a month">
      {months.map((m) => {
        const on = m.key === selected;
        return (
          <button key={m.key} onClick={() => onSelect(m.key)} aria-pressed={on} aria-label={`${monthName(m.key)}, ${formatMoney(m.value)}`}
            className="group flex flex-col items-stretch rounded-md pb-1 text-left cursor-pointer">
            <span className="flex h-28 items-end md:h-64">
              <span className={`w-full rounded-t-sm transition-colors ${on ? 'bg-brand' : 'bg-brand-soft group-hover:bg-muted'}`} style={{ height: `${Math.max((m.value / max) * 100, 2)}%` }} />
            </span>
            <span className={`mt-2 text-sm ${on ? 'font-semibold' : 'text-muted'}`}>{monthName(m.key, 'short')}</span>
            <span className={`text-[13px] tabular-nums ${on ? '' : 'text-muted'}`}>{formatMoneyShort(m.value)}</span>
          </button>
        );
      })}
    </div>
  );
}

/** The month as one bar, split by kind of spending. Doubles as the colour key for the rest of the app. */
export function FamilyBar({ data }: { data: { family: Family; value: number }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div>
      <div className="flex h-7 gap-[2px] overflow-hidden rounded-md" aria-hidden>
        {data.map((d) => <span key={d.family} style={{ flexGrow: d.value, background: familyColor(d.family) }} />)}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
        {data.map((d) => (
          <li key={d.family} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-[3px]" style={{ background: familyColor(d.family) }} aria-hidden />
            {FAMILIES[d.family]}<span className="font-semibold tabular-nums">{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Ranked bars. The tick is where the same category stood by this day last month. */
export function CategoryBars({ data, before, onSelect }: {
  data: CategoryTotal[]; before: Map<string, number>; onSelect: (name: string) => void;
}) {
  const max = Math.max(...data.map((d) => Math.max(d.value, before.get(d.name) ?? 0)), 1);
  return (
    <ul className="space-y-1">
      {data.map((d) => {
        const was = before.get(d.name);
        return (
          <li key={d.name}>
            <button onClick={() => onSelect(d.name)} className="grid w-full grid-cols-[1fr_auto] items-baseline gap-x-4 rounded-md py-2 text-left hover:bg-surface-2 cursor-pointer">
              <span className="truncate font-medium">{d.name}</span>
              <span className="font-semibold tabular-nums">{formatMoney(d.value)}</span>
              <span className="relative col-span-2 mt-1.5 block h-2 rounded-sm bg-surface-2">
                <span className="absolute inset-y-0 left-0 rounded-sm" style={{ width: `${Math.max(0, d.value / max) * 100}%`, background: familyColor(categoryMeta(d.name).family) }} />
                {was !== undefined && <span className="absolute -inset-y-1 w-[3px] border-x border-bg bg-fg box-content" style={{ left: `calc(${Math.max(0, was / max) * 100}% - 2px)` }} />}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
