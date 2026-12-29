import { useEffect, useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from 'recharts';
import { Card, Skeleton } from '@/shared/ui';
import { cn, formatMoney, formatMoneyShort } from '@/shared/utils';
import { getNetWorthHistory, type HistoryRange, type NetWorthPoint } from './profileService';

const RANGES: { id: HistoryRange; label: string }[] = [
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
  { id: 'all', label: 'All time' },
];
const tick = { fill: 'var(--muted)', fontSize: 12 };
const dayLabel = (iso: string, withYear = false) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString([], { month: 'short', day: 'numeric', ...(withYear ? { year: 'numeric' } : {}) });

/** Your net worth over time, one point a day from the day this started. `refreshKey` reloads it. */
export default function NetWorthChart({ refreshKey }: { refreshKey?: unknown }) {
  const [range, setRange] = useState<HistoryRange>('month');
  const [points, setPoints] = useState<NetWorthPoint[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const c = new AbortController();
    setFailed(false);
    getNetWorthHistory(range, c.signal).then(setPoints).catch(() => { if (!c.signal.aborted) setFailed(true); });
    return () => c.abort();
  }, [range, refreshKey]);

  const Tip = ({ active, payload }: TooltipProps<number, string>) => {
    if (!active || !payload?.length) return null;
    const p = payload[0].payload as NetWorthPoint;
    return (
      <div className="rounded-md border border-line bg-surface px-3 py-2 text-sm">
        <p className="text-muted">{dayLabel(p.day, true)}</p>
        <p className="font-semibold tabular-nums">{formatMoney(p.net)}</p>
      </div>
    );
  };

  const first = points?.[0];
  const last = points?.[points.length - 1];
  const change = first && last && points!.length > 1 ? last.net - first.net : null;

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Over time</h2>
          {change != null && (
            <p className={cn('text-sm tabular-nums', change >= 0 ? 'text-success' : 'text-danger')}>
              {change >= 0 ? '+' : '−'}{formatMoney(Math.abs(change))} since {dayLabel(first!.day)}
            </p>
          )}
        </div>
        <div role="radiogroup" aria-label="Time range" className="flex gap-1 rounded-lg bg-surface-2 p-1">
          {RANGES.map((r) => (
            <button key={r.id} type="button" role="radio" aria-checked={range === r.id} onClick={() => setRange(r.id)}
              className={cn('min-h-9 rounded-md px-3 text-sm font-semibold cursor-pointer', range === r.id ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg')}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        {failed ? <p className="text-sm text-muted">We couldn’t load the chart right now.</p>
          : points === null ? <Skeleton className="h-48" />
          : points.length < 2 ? (
            <p className="rounded-lg bg-surface-2 px-4 py-6 text-center text-sm text-muted">
              Your chart starts today. Ledgerly saves your net worth once a day, so check back in a few days to see it move.
            </p>
          ) : (
            <div className="h-48 sm:h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="nw-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--brand)" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="var(--brand)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="day" tick={tick} tickLine={false} axisLine={{ stroke: 'var(--line)' }} tickFormatter={(d) => dayLabel(d)} minTickGap={24} />
                  <YAxis tick={tick} tickLine={false} axisLine={false} width={56} tickFormatter={(v) => formatMoneyShort(v)} domain={['auto', 'auto']} />
                  <Tooltip content={<Tip />} />
                  <Area type="monotone" dataKey="net" stroke="var(--brand)" strokeWidth={2} fill="url(#nw-fill)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
      </div>
    </Card>
  );
}
