import { useEffect, useState } from 'react';
import { BellRing, CalendarClock } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/shared/ui';
import { Loading } from '@/shared/PageLoader';
import { updateUser } from '@/features/auth/authService';
import { useProfile } from '@/features/settings/profile';
import { cn, formatDate, formatMoney } from '@/shared/utils';
import { getUpcomingSubscriptions, type UpcomingSubscription } from './alertsService';

/** Subscription reminders: the on/off switch and what Ledgerly expects to renew next. */
export default function AlertsSection() {
  const { profile, patch } = useProfile();
  const [upcoming, setUpcoming] = useState<UpcomingSubscription[] | null>(null);
  const [saving, setSaving] = useState(false);
  const on = profile?.subscriptionAlerts ?? true;

  useEffect(() => {
    const c = new AbortController();
    getUpcomingSubscriptions(c.signal).then(setUpcoming).catch(() => setUpcoming([]));
    return () => c.abort();
  }, []);

  const toggle = async () => {
    setSaving(true);
    try {
      await updateUser({ subscriptionAlerts: !on });
      patch({ subscriptionAlerts: !on });
      toast.success(!on ? 'Subscription alerts are on' : 'Subscription alerts are off');
    } catch {
      toast.error('Couldn’t change that. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand-soft text-brand"><BellRing className="h-5 w-5" aria-hidden /></span>
          <div>
            <h2 id="alerts-title" className="text-base font-semibold">Subscription alerts</h2>
            <p className="mt-0.5 text-sm text-muted">We email you 3 days before a repeating charge, so you can cancel what you don’t use.</p>
          </div>
        </div>
        <button type="button" role="switch" aria-checked={on} aria-labelledby="alerts-title" disabled={saving || !profile} onClick={toggle}
          className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer disabled:opacity-60', on ? 'bg-brand' : 'bg-line')}>
          <span className={cn('absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-[left]', on ? 'left-6' : 'left-1')} />
        </button>
      </div>

      {on && profile && profile.emailVerified === false && (
        <p className="mt-4 rounded-md bg-surface-2 px-3 py-2 text-sm text-muted">
          We only email addresses you’ve confirmed. Reset your password once, or sign in with Google, to confirm {profile.email}.
        </p>
      )}

      <h3 className="mb-2 mt-6 text-sm font-semibold">Renewing in the next month</h3>
      {upcoming === null ? <Loading label="Looking for renewals" /> : upcoming.length === 0 ? (
        <p className="text-sm text-muted">No repeating charges found yet. Ledgerly spots one after it charges you twice, about a month apart.</p>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {upcoming.map((s) => (
            <li key={s.title} className="flex items-center gap-3 px-4 py-3">
              <CalendarClock className="h-4 w-4 shrink-0 text-muted" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{s.title}</p>
                <p className="text-sm text-muted">Expected {formatDate(s.nextCharge)}</p>
              </div>
              <p className="font-semibold tabular-nums">{formatMoney(s.amount)}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
