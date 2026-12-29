import { Info } from 'lucide-react';
import { cn } from '@/shared/utils';

/** The reminder that net worth and home values are estimates, not exact figures. */
export default function EstimateNote({ text, className }: { text: string; className?: string }) {
  return (
    <p role="note" className={cn('flex gap-2 rounded-md bg-surface-2 px-3 py-2.5 text-sm text-muted', className)}>
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>{text}</span>
    </p>
  );
}
