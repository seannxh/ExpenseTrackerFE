import { useEffect, useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from 'recharts';
import { Loading } from '@/shared/PageLoader';
import { cn, formatDate, formatMoney, formatMoneyShort, parseDate, toISODate } from '@/shared/utils';
import { useProfile } from '@/features/settings/profile';
import { changeOverMonth, changeSinceStart, lineFrom, rangeStart, type DrawnPoint } from './netWorthHistory';
import { getNetWorthHistory, type HistoryRange, type NetWorthPoint } from './profileService';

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
 * Your net worth over time, one point a day, from the day you joined. The line is flat at zero until tracking began, and
 * only days Ledgerly saved have a figure. Give it the total as `refreshKey` once that has loaded, since loading it saves today's
 * point; it waits while that is null, and reloads when it changes.
 */
export default function NetWorthChart({ refreshKey, className }: { refreshKey: number | null; className?: string }) {
  const { profile } = useProfile();
  const [range, setRange] = useState<HistoryRange>('all');
  const [points, setPoints] = useState<NetWorthPoint[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (refreshKey === null) return;
    const c = new AbortController();
    setFailed(false);
    getNetWorthHistory('all', c.signal).then(setPoints).catch(() => { if (!c.signal.aborted) setFailed(true); });
    return () => c.abort();
  }, [refreshKey]);

  const today = toISODate(new Date());
  const first = points?.[0];
  const joined = profile?.createdAt ? toISODate(new Date(profile.createdAt)) : null;
  const joinedEarlier = !!joined && !!first && joined < first.day;

  // Before the first saved day the line lies flat at zero. That's only drawn: no total was saved for those days.
  const shown = useMemo(() => {
    if (!points?.length) return [];
    const from = rangeStart(range, today, joined && joined < points[0].day ? joined : points[0].day);
    return lineFrom(points, from).map((p) => ({ ...p, t: time(p.day) }));
  }, [points, range, today, joined]);
  const fewSaved = shown.filter((p) => !p.drawn).length < 15;
  const start = shown[0]?.t ?? 0;
  const end = shown[shown.length - 1]?.t ?? 0;
  const ticks = [0, 1, 2, 3].map((i) => start + ((end - start) * i) / 3);
  const longSpan = end - start > 300 * 86_400_000;

  const Tip = ({ active, payload }: TooltipProps<number, string>) => {
    if (!active || !payload?.length) return null;
    const p = payload[0].payload as DrawnPoint;
    if (p.drawn) return null;
    return (
      <div className="rounded-md border border-line bg-surface px-3 py-2 text-sm">
        <p className="text-muted">{formatDate(p.day)}</p>
        <p className="font-semibold tabular-nums">{formatMoney(p.net)}</p>
      </div>
    );
  };

  return (
    <section className={className}>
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
          : points === null ? <Loading label="Loading the chart" className="h-48" />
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
                      <Tooltip content={<Tip />} />
                      <Area type="monotone" dataKey="net" stroke="var(--brand)" strokeWidth={2} fill="url(#nw-fill)" isAnimationActive={false} activeDot={({ cx, cy, payload }) => (payload.drawn ? <g /> : <circle cx={cx} cy={cy} r={4} fill="var(--brand)" />)}
                        dot={({ key, cx, cy, payload }) => (fewSaved && !payload.drawn ? <circle key={key} cx={cx} cy={cy} r={3} fill="var(--brand)" /> : <g key={key} />)} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </>
          )}
      </div>
    </section>
  );
}
