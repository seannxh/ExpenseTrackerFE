import { parseDate, toISODate } from './utils';

/** The six weeks a month's calendar shows, starting on a Sunday, as yyyy-MM-dd. */
export const calendarDays = (month: string) => {
  const first = parseDate(`${month}-01`);
  return Array.from({ length: 42 }, (_, i) => toISODate(new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay() + i)));
};

export const addDays = (iso: string, days: number) => {
  const d = parseDate(iso);
  return toISODate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days));
};

/** The same day some months away, or that month's last day when it is shorter (Jan 31 to Feb 28). */
export const addMonths = (iso: string, months: number) => {
  const d = parseDate(iso);
  const last = new Date(d.getFullYear(), d.getMonth() + months + 1, 0);
  return toISODate(new Date(last.getFullYear(), last.getMonth(), Math.min(d.getDate(), last.getDate())));
};

/** Where an arrow or page key moves to in the calendar, or null for any other key. */
export const dayAfterKey = (iso: string, key: string): string | null => {
  switch (key) {
    case 'ArrowLeft': return addDays(iso, -1);
    case 'ArrowRight': return addDays(iso, 1);
    case 'ArrowUp': return addDays(iso, -7);
    case 'ArrowDown': return addDays(iso, 7);
    case 'Home': return addDays(iso, -parseDate(iso).getDay());
    case 'End': return addDays(iso, 6 - parseDate(iso).getDay());
    case 'PageUp': return addMonths(iso, -1);
    case 'PageDown': return addMonths(iso, 1);
    default: return null;
  }
};
