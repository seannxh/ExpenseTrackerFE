import type { ReactNode } from 'react';
import { cn } from '@/shared/utils';
import { useSeen } from './useSeen';

/** Slides its content in the first time it scrolls into view. */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const { ref, seen } = useSeen<HTMLDivElement>();
  return <div ref={ref} className={cn('reveal', seen && 'is-in', className)}>{children}</div>;
}
