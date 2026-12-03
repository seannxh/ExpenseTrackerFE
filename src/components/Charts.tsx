import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { categoryMeta, formatMoney, formatMoneyShort } from '../lib/utils';
import type { CategoryTotal, SeriesPoint } from '../lib/analytics';

const tick = { fill: 'var(--muted)', fontSize: 12 };

function TooltipBox({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="text-muted">{label ?? p.name}</p>
      <p className="mt-0.5 text-sm font-semibold text-fg">{formatMoney(p.value)}</p>
    </div>
  );
}

export function SpendingTrend({ data }: { data: SeriesPoint[] }) {
  if (data.length === 0 || data.every((d) => d.value === 0)) {
    return <div className="grid h-64 place-items-center text-sm text-muted">No spending in this period yet.</div>;
  }
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id="trend" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 3" />
          <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis tick={tick} tickLine={false} axisLine={false} tickFormatter={formatMoneyShort} width={56} />
          <Tooltip content={<TooltipBox />} cursor={{ stroke: 'var(--line)' }} />
          <Area type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={2.5} fill="url(#trend)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryDonut({ data, total }: { data: CategoryTotal[]; total: number }) {
  if (data.length === 0) {
    return <div className="grid h-64 place-items-center text-sm text-muted">No spending in this period yet.</div>;
  }
  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="relative h-52 w-52 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={66} outerRadius={96} paddingAngle={2} stroke="none">
              {data.map((d) => <Cell key={d.name} fill={categoryMeta(d.name).color} />)}
            </Pie>
            <Tooltip content={<TooltipBox />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-xs text-muted">Total</p>
            <p className="text-lg font-semibold tabular-nums">{formatMoney(total)}</p>
          </div>
        </div>
      </div>

      <ul className="w-full flex-1 space-y-3">
        {data.slice(0, 6).map((d) => (
          <li key={d.name} className="flex items-center gap-3 text-sm">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: categoryMeta(d.name).color }} />
            <span className="flex-1 truncate">{d.name}</span>
            <span className="tabular-nums text-muted">{total ? Math.round((d.value / total) * 100) : 0}%</span>
            <span className="w-20 text-right font-medium tabular-nums">{formatMoney(d.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
