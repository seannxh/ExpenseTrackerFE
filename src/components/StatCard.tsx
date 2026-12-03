import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from 'lucide-react';
import { Card, Skeleton } from './ui';
import { cn } from '../lib/utils';

export default function StatCard({ label, icon: Icon, value, sub, delta, loading, children }: {
  label: string;
  icon: LucideIcon;
  value: ReactNode;
  sub?: ReactNode;
  /** % change vs previous period; for spending, up is "bad". */
  delta?: number | null;
  loading?: boolean;
  children?: ReactNode;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted">{label}</p>
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-soft text-brand"><Icon className="h-4 w-4" /></span>
      </div>
      {loading ? (
        <><Skeleton className="mt-4 h-8 w-32" /><Skeleton className="mt-3 h-3 w-24" /></>
      ) : (
        <>
          <p className="mt-3 text-[28px] font-semibold leading-none tracking-tight tabular-nums">{value}</p>
          <div className="mt-3 flex items-center gap-2 text-xs text-muted">
            {delta != null && Number.isFinite(delta) && (
              <span className={cn('inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium',
                delta > 0 ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success')}>
                {delta > 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                {Math.abs(delta).toFixed(0)}%
              </span>
            )}
            {sub}
          </div>
          {children}
        </>
      )}
    </Card>
  );
}
