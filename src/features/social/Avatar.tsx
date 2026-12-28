import { cn } from '@/shared/utils';

/** A letter circle for a username. No photos: other people only see the username. */
export function UserAvatar({ username, className }: { username: string; className?: string }) {
  return (
    <span aria-hidden className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-bold uppercase text-brand', className)}>
      {username.slice(0, 1)}
    </span>
  );
}
