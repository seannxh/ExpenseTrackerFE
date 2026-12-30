import { useEffect, useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { Area, AreaChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from 'recharts';
import { Card, Skeleton } from '@/shared/ui';
import { cn, formatDate, formatMoney, formatMoneyShort, parseDate, toISODate } from '@/shared/utils';
import { useProfile } from '@/features/settings/profile';
import { changeOverMonth, changeSinceStart, inRange } from './netWorthHistory';
import { getAssets, getNetWorthHistory, type HistoryRange, type NetWorthPoint } from './profileService';

const RANGES: { id: HistoryRange; label: string }[] = [
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
  { id: 'all', label: 'All time' },
];
const tick = { fill: 'var(--muted)', fontSize: 12 };
const time = (iso: string) => parseDate(iso).getTime();
const shortDay = (t: number, withYear: boolean) =>
  new Date(t).toLocaleDateString('en-US', withYear ? { month: 'short', year: 'numeric' } : { month: 'short', day: 'numeric' });

function Change({ label, amount, missing }: { label: string; amount: number | null; missing: string }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      {amount === null ? <dd className="text-sm">{missing}</dd> : (
        <dd className={cn('text-lg font-bold tabular-nums', amount >= 0 ? 'text-success' : 'text-danger')}>{amount >= 0 ? '+' : '−'}{formatMoney(Math.abs(amount))}</dd>
      )}
    </div>
  );
}

/**
 * Your net worth over time, one point a day, from the day you joined. Only days Ledgerly saved are drawn, so there is
 * nothing before tracking began. `refreshKey` reloads it; `saveToday` makes sure today is saved first.
 */
export default function NetWorthChart({ refreshKey, startWith = 'month', saveToday, className }: {
  refreshKey?: unknown; startWith?: HistoryRange; saveToday?: boolean; className?: string;
}) {
  const { profile } = useProfile();
  const [range, setRange] = useState<HistoryRange>(startWith);
  const [points, setPoints] = useState<NetWorthPoint[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const c = new AbortController();
    setFailed(false);
    const ready = saveToday ? getAssets().catch(() => null) : Promise.resolve(null); // loading your net worth saves today's point
    ready.then(() => getNetWorthHistory('all', c.signal)).then(setPoints).catch(() => { if (!c.signal.aborted) setFailed(true); });
    return () => c.abort();
  }, [refreshKey, saveToday]);

  const today = toISODate(new Date());
  const shown = useMemo(() => inRange(points ?? [], range, today).map((p) => ({ ...p, t: time(p.day) })), [points, range, today]);
  const first = points?.[0];
  const joined = profile?.createdAt ? toISODate(new Date(profile.createdAt)) : null;
  const joinedEarlier = !!joined && !!first && joined < first.day;

  // All time starts the day they joined, even though the line only starts with the first saved day.
  const start = range === 'all' && joinedEarlier ? time(joined) : shown[0]?.t ?? 0;
  const end = shown[shown.length - 1]?.t ?? 0;
  const ticks = [0, 1, 2, 3].map((i) => start + ((end - start) * i) / 3);
  // Wide enough to hold its label, so a short wait before tracking is just left blank.
  const untracked = range === 'all' && joinedEarlier && time(first.day) - start > (end - start) * 0.35 ? time(first.day) : null;
  const longSpan = end - start > 300 * 86_400_000;

  const Tip = ({ active, payload }: TooltipProps<number, string>) => {
    if (!active || !payload?.length) return null;
    const p = payload[0].payload as NetWorthPoint;
    return (
      <div className="rounded-md border border-line bg-surface px-3 py-2 text-sm">
        <p className="text-muted">{formatDate(p.day)}</p>
        <p className="font-semibold tabular-nums">{formatMoney(p.net)}</p>
      </div>
    );
  };

  return (
    <Card className={cn('p-5', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Net worth over time</h2>
          <p className="mt-0.5 text-sm text-muted">
            {joined && <>You joined {formatDate(joined)}. </>}
            {joinedEarlier && points!.length > 1 && <>Tracking started {formatDate(first.day)}. </>}
            <span className="inline-flex items-center gap-1"><Lock className="h-3 w-3" aria-hidden />Only you can see this.</span>
          </p>
        </div>
        {points && points.length > 1 && (
          <div role="radiogroup" aria-label="Time range" className="flex gap-1 rounded-lg bg-surface-2 p-1">
            {RANGES.map((r) => (
              <button key={r.id} type="button" role="radio" aria-checked={range === r.id} onClick={() => setRange(r.id)}
                className={cn('min-h-9 rounded-md px-3 text-sm font-semibold cursor-pointer', range === r.id ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg')}>
                {r.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4">
        {failed ? <p className="text-sm text-muted">We couldn’t load the chart right now.</p>
          : points === null ? <Skeleton className="h-48" />
          : points.length < 2 ? (
            <div className="rounded-lg bg-surface-2 px-4 py-6 text-center">
              <p className="font-semibold">{!first || first.day >= today ? 'Tracking starts today' : `Tracking started ${formatDate(first.day)}`}{first && `, at ${formatMoney(first.net)}`}</p>
              <p className="mx-auto mt-1 max-w-sm text-pretty text-sm text-muted">Ledgerly saves your net worth once a day from here on. Come back in a few days to see it move.</p>
            </div>
          ) : (
            <>
              <dl className="mb-4 grid grid-cols-2 gap-4">
                <Change label={`Since ${formatDate(first!.day)}`} amount={changeSinceStart(points)} missing="" />
                <Change label="Over the last month" amount={changeOverMonth(points)} missing="Shows after a month of tracking." />
              </dl>
              {shown.length < 2 ? <p className="rounded-lg bg-surface-2 px-4 py-6 text-center text-sm text-muted">Not enough days saved in this range yet. Try All time.</p> : (
                <div className="h-48 sm:h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={shown} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="nw-fill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--brand)" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="var(--brand)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="t" type="number" domain={[start, end]} ticks={ticks} tick={tick} tickLine={false} axisLine={{ stroke: 'var(--line)' }} tickFormatter={(t: number) => shortDay(t, longSpan)} minTickGap={16} />
                      <YAxis tick={tick} tickLine={false} axisLine={false} width={60} tickFormatter={(v: number) => formatMoneyShort(v)} domain={['auto', 'auto']} />
                      {untracked && <ReferenceArea x1={start} x2={untracked} fill="var(--surface-2)" fillOpacity={0.6} label={{ value: 'Not tracked yet', fill: 'var(--muted)', fontSize: 13 }} />}
                      <Tooltip content={<Tip />} />
                      <Area type="monotone" dataKey="net" stroke="var(--brand)" strokeWidth={2} fill="url(#nw-fill)" isAnimationActive={false} dot={shown.length < 15 ? { r: 3, fill: 'var(--brand)' } : false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </>
          )}
      </div>
    </Card>
  );
}
