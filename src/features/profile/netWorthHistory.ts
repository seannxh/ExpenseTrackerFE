import { addDays, addMonths } from '@/shared/calendar';
import type { HistoryRange, NetWorthPoint } from './profileService';

/** The first day a range shows. Nothing goes back further than the day they joined. */
export const rangeStart = (range: HistoryRange, today: string, joined: string) => {
  const from = range === 'all' ? joined : addMonths(today, range === 'month' ? -1 : -12);
  return from < joined ? joined : from;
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

/** A point on the chart's line. `drawn` ones only shape the line: nobody's net worth was saved that day. */
export type DrawnPoint = NetWorthPoint & { drawn?: boolean };

/**
 * The line to draw from `from` on: flat at zero until the first saved day, then every saved day. A gap between saved
 * days stays level at the last total until the next one. Changes are never worked out from these extra points.
 */
export const lineFrom = (all: NetWorthPoint[], from: string): DrawnPoint[] => {
  const line: DrawnPoint[] = [];
  const points = all.filter((p) => p.day >= from);
  const earlier = all.filter((p) => p.day < from).pop();
  let level: NetWorthPoint = earlier ?? { day: from, owned: 0, owed: 0, net: 0 };
  if (points.length && points[0].day > from) line.push({ ...level, day: from, drawn: true });
  for (const p of points) {
    const before = addDays(p.day, -1);
    const drawnTo = line[line.length - 1]?.day;
    if (drawnTo && drawnTo < before) line.push({ ...level, day: before, drawn: true });
    line.push(p);
    level = p;
  }
  return line;
};
