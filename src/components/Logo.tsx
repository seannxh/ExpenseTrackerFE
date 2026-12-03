import { cn } from '../lib/utils';

export function Logo({ light, compact }: { light?: boolean; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
        <rect width="32" height="32" rx="8" fill="#4f46e5" />
        <path d="M9 21l5-6 4 3 5-8" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {!compact && (
        <span className={cn('text-lg font-semibold tracking-tight', light ? 'text-white' : 'text-fg')}>Ledgerly</span>
      )}
    </span>
  );
}
