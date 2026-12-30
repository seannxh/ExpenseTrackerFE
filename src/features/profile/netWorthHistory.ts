import { addMonths } from '@/shared/calendar';
import type { HistoryRange, NetWorthPoint } from './profileService';

/** The saved days a range covers, oldest first. Days nothing was saved stay missing; none are made up. */
export const inRange = (points: NetWorthPoint[], range: HistoryRange, today: string) => {
  if (range === 'all') return points;
  const from = addMonths(today, range === 'month' ? -1 : -12);
  return points.filter((p) => p.day >= from);
};

/** How the total moved from the first saved day to the last one, or null with only one day. */
export const changeSinceStart = (points: NetWorthPoint[]) =>
  points.length > 1 ? points[points.length - 1].net - points[0].net : null;

/** How it moved over the last month, or null while it has been kept for less than that. */
export const changeOverMonth = (points: NetWorthPoint[]) => {
  const last = points[points.length - 1];
  if (!last) return null;
  const monthAgo = addMonths(last.day, -1);
  const then = points.filter((p) => p.day <= monthAgo).pop();
  return then ? last.net - then.net : null;
};
