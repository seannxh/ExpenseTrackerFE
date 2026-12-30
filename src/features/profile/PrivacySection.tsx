import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/shared/ui';
import { Loading } from '@/shared/PageLoader';
import { cn } from '@/shared/utils';
import { getPrivacy, updatePrivacy, type Privacy } from './profileService';

const ROWS: { key: keyof Privacy; label: string }[] = [
  { key: 'photos', label: 'Profile picture and background' },
  { key: 'netWorth', label: 'Net worth' },
  { key: 'spending', label: 'What I spent and % saved this month' },
  { key: 'posts', label: 'My deal posts' },
  { key: 'comments', label: 'My comments' },
  { key: 'level', label: 'My level and badges' },
];

/** What people who follow you back can see. Everyone else sees nothing. */
export default function PrivacySection() {
  const [p, setP] = useState<Privacy | null>(null);
  useEffect(() => { getPrivacy().then(setP).catch(() => setP(null)); }, []);

  const flip = async (key: keyof Privacy) => {
    if (!p) return;
    const next = { ...p, [key]: !p[key] };
    setP(next);
    try { setP(await updatePrivacy({ [key]: next[key] })); }
    catch { setP(p); toast.error('Couldn’t change that. Please try again.'); }
  };

  return (
    <Card className="p-6">
      <div id="privacy" className="flex gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-brand-soft text-brand"><ShieldCheck className="h-5 w-5" aria-hidden /></span>
        <div>
          <h2 className="text-base font-semibold">Profile privacy</h2>
          <p className="mt-0.5 text-sm text-muted">Your profile is private. Only people you follow each other with can open it, and they only see what you turn on here. Each asset has its own switch on its page.</p>
        </div>
      </div>
      {!p ? <Loading label="Loading your privacy settings" className="h-40" /> : (
        <ul className="mt-5 divide-y divide-line rounded-lg border border-line">
          {ROWS.map(({ key, label }) => (
            <li key={key} className="flex items-center justify-between gap-4 px-4 py-3">
              <span id={`privacy-${key}`} className="text-sm font-medium">{label}</span>
              <button type="button" role="switch" aria-checked={p[key]} aria-labelledby={`privacy-${key}`} onClick={() => flip(key)}
                className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer', p[key] ? 'bg-brand' : 'bg-line')}>
                <span className={cn('absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-[left]', p[key] ? 'left-6' : 'left-1')} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
