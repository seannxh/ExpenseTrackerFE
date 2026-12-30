import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Tag } from 'lucide-react';
import { formatMoney } from '@/shared/utils';
import { Loading } from '@/shared/PageLoader';
import { getDeals, type Deal } from '@/features/deals/dealService';
import { DealPhoto } from '@/features/deals/DealMedia';
import GoalArt from './GoalArt';
import { countdownText, pickDeals } from './goalText';
import type { Goal } from './profileService';

/** The top of your own profile: your goals with progress, and deals that could help you get there. */
export default function ProfileHighlights({ goals, onOpenGoals }: { goals: Goal[]; onOpenGoals: () => void }) {
  const [deals, setDeals] = useState<Deal[] | null>(null);
  useEffect(() => { getDeals('top', '').then((p) => setDeals(p.content)).catch(() => setDeals([])); }, []);
  const open = goals.filter((g) => g.percent < 100).slice(0, 3);
  const suggested = deals ? pickDeals(deals, goals) : [];

  return (
    <div className="mt-6 space-y-6">
      {open.length > 0 && (
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-lg font-bold">Your goals</h2>
            <button type="button" onClick={onOpenGoals} className="text-sm font-semibold text-brand hover:underline cursor-pointer">See all</button>
          </div>
          <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {open.map((g) => (
              <button key={g.id} type="button" onClick={onOpenGoals} className="relative h-44 w-64 shrink-0 snap-start overflow-hidden rounded-2xl text-left shadow-md cursor-pointer">
                <GoalArt imageUrl={g.imageUrl} title={g.title} className="absolute inset-0 h-full w-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate font-bold">{g.title}</p>
                    <p className="text-sm font-semibold tabular-nums">{g.percent}%</p>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/25">
                    <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-400" style={{ width: `${Math.max(3, g.percent)}%` }} />
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-white/90">{countdownText(g)}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {deals === null && <Loading label="Looking for deals" />}
      {suggested.length > 0 && (
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-lg font-bold">Deals for you</h2>
            <Link to="/deals" className="text-sm font-semibold text-brand hover:underline">All deals</Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {suggested.map((d) => (
              <Link key={d.id} to="/deals" className="overflow-hidden rounded-2xl border border-line bg-surface transition hover:-translate-y-0.5 hover:shadow-md">
                {d.hasImage ? <DealPhoto id={d.id} alt={d.title} className="aspect-[4/3] rounded-none border-0" /> : (
                  <div className="grid aspect-[4/3] place-items-center bg-gradient-to-br from-brand-soft to-surface-2 text-brand"><Tag className="h-6 w-6" aria-hidden /></div>
                )}
                <div className="p-2.5">
                  <p className="line-clamp-2 text-sm font-semibold">{d.title}</p>
                  <p className="text-xs text-muted">{d.store}{d.price != null ? ` · ${formatMoney(d.price)}` : ''}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
