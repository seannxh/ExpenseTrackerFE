import type { Expense } from '../services/expenseService';
import { parseDate, toISODate } from './utils';

export type PeriodKey = 'month' | 'last-month' | '90d' | 'year' | 'all';
export type Range = { start?: string; end?: string };

export const PERIODS: { key: PeriodKey; label: string }[] = [
  { key: 'month', label: 'This month' },
  { key: 'last-month', label: 'Last month' },
  { key: '90d', label: 'Last 90 days' },
  { key: 'year', label: 'This year' },
  { key: 'all', label: 'All time' },
];

const monthRange = (y: number, m: number): Range => ({
  start: toISODate(new Date(y, m, 1)),
  end: toISODate(new Date(y, m + 1, 0)),
});

/** Current range and the equivalent previous range (for "vs last period"). */
export function getRanges(key: PeriodKey, now = new Date()): { current: Range; previous: Range | null } {
  const y = now.getFullYear();
  const m = now.getMonth();
  switch (key) {
    case 'month':
      return { current: monthRange(y, m), previous: monthRange(y, m - 1) };
    case 'last-month':
      return { current: monthRange(y, m - 1), previous: monthRange(y, m - 2) };
    case 'year':
      return {
        current: { start: `${y}-01-01`, end: `${y}-12-31` },
        previous: { start: `${y - 1}-01-01`, end: `${y - 1}-12-31` },
      };
    case '90d': {
      const end = new Date(y, m, now.getDate());
      const start = new Date(y, m, now.getDate() - 89);
      const pEnd = new Date(y, m, now.getDate() - 90);
      const pStart = new Date(y, m, now.getDate() - 179);
      return {
        current: { start: toISODate(start), end: toISODate(end) },
        previous: { start: toISODate(pStart), end: toISODate(pEnd) },
      };
    }
    default:
      return { current: {}, previous: null };
  }
}

export const inRange = (e: Expense, r: Range) => {
  const d = (e.date || '').slice(0, 10);
  if (r.start && d < r.start) return false;
  if (r.end && d > r.end) return false;
  return true;
};

export const sum = (list: Expense[]) => list.reduce((s, e) => s + (Number.isFinite(e.amount) ? e.amount : 0), 0);

export type CategoryTotal = { name: string; value: number };

export const byCategory = (list: Expense[]): CategoryTotal[] => {
  const acc = new Map<string, number>();
  for (const e of list) acc.set(e.category || 'Other', (acc.get(e.category || 'Other') ?? 0) + e.amount);
  return [...acc.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
};

export type SeriesPoint = { label: string; value: number };

/** Daily buckets for short ranges, monthly buckets for long ones. */
export function buildSeries(list: Expense[], range: Range, today = new Date()): SeriesPoint[] {
  const dates = list.map((e) => e.date.slice(0, 10)).sort();
  const start = range.start ?? dates[0];
  const todayIso = toISODate(today);
  const end = range.end && range.end < todayIso ? range.end : todayIso;
  if (!start || start > end) return [];

  const spanDays = (parseDate(end).getTime() - parseDate(start).getTime()) / 86_400_000;

  if (spanDays <= 45) {
    const totals = new Map<string, number>();
    for (const e of list) totals.set(e.date.slice(0, 10), (totals.get(e.date.slice(0, 10)) ?? 0) + e.amount);
    const out: SeriesPoint[] = [];
    for (let d = parseDate(start); toISODate(d) <= end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
      const iso = toISODate(d);
      out.push({ label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), value: totals.get(iso) ?? 0 });
    }
    return out;
  }

  const totals = new Map<string, number>();
  for (const e of list) totals.set(e.date.slice(0, 7), (totals.get(e.date.slice(0, 7)) ?? 0) + e.amount);
  const out: SeriesPoint[] = [];
  const s = parseDate(start);
  const eDate = parseDate(end);
  for (let d = new Date(s.getFullYear(), s.getMonth(), 1); d <= eDate; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    out.push({ label: d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }), value: totals.get(key) ?? 0 });
  }
  return out;
}
