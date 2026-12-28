import { API } from '@/features/auth/authService';
import { formatMoney, parseDate } from '@/shared/utils';

/** One purchase Ledgerly watches until the store stops refunding a lower price. Mirrors the backend's response. */
export type WatchedItem = {
  id: number;
  expenseId: number | null;
  name: string;
  store: string;
  pricePaid: number;
  purchasedOn: string; // yyyy-MM-dd
  returnBy: string | null;
  priceAdjustBy: string | null;
  lowestSeenPrice: number | null;
  /** Last day to get money back, or null once every window has closed. */
  claimBy: string | null;
  /** PRICE_ADJUST: ask the store for the difference. RETURN: return it and buy it again. */
  claimHow: 'PRICE_ADJUST' | 'RETURN' | 'CLOSED';
  savings: number;
  claimable: boolean;
};

/** Either expenseId alone (the rest is copied from that expense), or the details typed in. */
export type NewWatch = {
  expenseId?: number;
  name?: string;
  store?: string;
  pricePaid?: number;
  purchasedOn?: string;
  returnBy?: string;
};

const timezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export const getWatchedItems = async () =>
  (await API.get<WatchedItem[]>('watched-items', { params: { timezone: timezone() } })).data;

export const watchItem = async (item: NewWatch) =>
  (await API.post<WatchedItem>('watched-items', item, { params: { timezone: timezone() } })).data;

/** Records a price seen after buying. The backend keeps the lowest one. */
export const recordPrice = async (id: number, price: number) =>
  (await API.post<WatchedItem>(`watched-items/${id}/price`, { price }, { params: { timezone: timezone() } })).data;

export const stopWatching = async (id: number) => { await API.delete(`watched-items/${id}`); };

const DAY = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

/** Whole days from today to an ISO date, counted in local days. */
export function daysUntil(iso: string, today = new Date()) {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((parseDate(iso).getTime() - start.getTime()) / 86_400_000);
}

/** The one line that tells the user what they can do, and by when. */
export function claimLine(item: WatchedItem, today = new Date()) {
  if (item.claimHow === 'CLOSED' || !item.claimBy) {
    return item.returnBy || item.priceAdjustBy ? 'The store’s refund window has closed.' : 'Add the store’s return date to get reminders.';
  }
  const days = daysUntil(item.claimBy, today);
  const day = days === 0 ? 'today' : days === 1 ? 'tomorrow' : DAY.format(parseDate(item.claimBy));
  const by = days <= 1 ? day : `by ${day}`;
  if (item.claimable) {
    return item.claimHow === 'PRICE_ADJUST'
      ? `Ask ${item.store} for ${formatMoney(item.savings)} back ${by}.`
      : `Return it to ${item.store} and buy it again ${by} to save ${formatMoney(item.savings)}.`;
  }
  return item.claimHow === 'PRICE_ADJUST'
    ? `${item.store} refunds a lower price until ${day}.`
    : `${item.store} takes it back until ${day}.`;
}
