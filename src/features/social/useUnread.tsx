import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { BADGE_POLL_MS, getUnread, type Unread } from './socialService';

type Ctx = Unread & { refresh: () => void };
const UnreadContext = createContext<Ctx>({ messages: 0, friendRequests: 0, refresh: () => {} });

export const useUnread = () => useContext(UnreadContext);

/** Asks for unread messages and friend requests every 30 seconds while the tab is visible. */
export function UnreadProvider({ children }: { children: ReactNode }) {
  const [counts, setCounts] = useState<Unread>({ messages: 0, friendRequests: 0 });

  const refresh = useCallback(() => {
    getUnread().then(setCounts).catch(() => { /* a missed badge update isn't worth an error */ });
  }, []);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, BADGE_POLL_MS);
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [refresh]);

  const value = useMemo(() => ({ ...counts, refresh }), [counts, refresh]);
  return <UnreadContext.Provider value={value}>{children}</UnreadContext.Provider>;
}

export function Badge({ count, label }: { count: number; label: string }) {
  if (count <= 0) return null;
  return (
    <span className="ml-1.5 inline-grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-brand-fg">
      {count > 99 ? '99+' : count}<span className="sr-only"> {label}</span>
    </span>
  );
}
