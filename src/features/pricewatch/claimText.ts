import { formatMoney, parseDate } from '@/shared/utils';
import type { WatchedItem } from './watchService';

/* Plain text helpers, kept apart from the API client so they test without a backend address. */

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
