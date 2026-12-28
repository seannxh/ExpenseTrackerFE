import { API } from '@/features/auth/authService';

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
