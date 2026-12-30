import type { BankConnection } from '@/features/bank/bankService';

/** When every working login had been read: the oldest of their times, so it never sounds fresher than it is. */
export const lastUpdated = (connections: BankConnection[]): string | null =>
  connections.filter((c) => !c.needsLogin && c.balancesAt).map((c) => c.balancesAt!).sort()[0] ?? null;

/** "12:31 AM" for today, "Dec 29, 11:45 PM" for any other day. */
export const whenUpdated = (iso: string, now = new Date()) => {
  const at = new Date(iso);
  const time: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' };
  return at.toDateString() === now.toDateString() ? at.toLocaleTimeString('en-US', time) : at.toLocaleString('en-US', { month: 'short', day: 'numeric', ...time });
};
