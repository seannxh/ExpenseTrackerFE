import { Check, Circle } from 'lucide-react';
import { cn } from '@/shared/utils';

/** Mirrors the backend rule: 8-72 characters with at least one digit and one uppercase letter. */
export const passwordChecks = (p: string) => [
  { ok: p.length >= 8 && p.length <= 72, label: '8–72 characters' },
  { ok: /\d/.test(p), label: 'A number' },
  { ok: /[A-Z]/.test(p), label: 'An uppercase letter' },
];

export const isStrongPassword = (p: string) => passwordChecks(p).every((c) => c.ok);

export default function PasswordRules({ password }: { password: string }) {
  const checks = passwordChecks(password);
  const met = checks.filter((c) => c.ok).length;
  const bar = met === 3 ? (password.length >= 12 && /[^A-Za-z0-9]/.test(password) ? 'bg-success' : 'bg-brand') : met === 2 ? 'bg-warn' : 'bg-danger';

  return (
    <div className="mt-2.5" aria-live="polite">
      <div className="flex gap-1.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className={cn('h-1 flex-1 rounded-full transition-colors', password && i < met ? bar : 'bg-line')} />
        ))}
      </div>
      <ul className="mt-2.5 grid gap-1.5 text-xs">
        {checks.map((c) => (
          <li key={c.label} className={cn('flex items-center gap-2', c.ok ? 'text-success' : 'text-muted')}>
            {c.ok ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
            {c.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
