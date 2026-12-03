import {
  Utensils, Home, Zap, Car, Sparkles, ShoppingBag, HeartPulse, Film, type LucideIcon,
} from 'lucide-react';

export const cn = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const moneyCompact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
export const formatMoney = (n: number) => money.format(Number.isFinite(n) ? n : 0);
export const formatMoneyShort = (n: number) => moneyCompact.format(Number.isFinite(n) ? n : 0);

/** Parse a yyyy-MM-dd string as a LOCAL date (new Date('2025-01-05') would shift by timezone). */
export const parseDate = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
export const toISODate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const formatDate = (s: string) =>
  parseDate(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export type CategoryMeta = { icon: LucideIcon; color: string };

/** Categories offered in the form. Unknown categories coming from the API still render (fallback). */
export const CATEGORIES = ['Food', 'Rent', 'Utilities', 'Transportation', 'Shopping', 'Health', 'Entertainment', 'Other'];

const META: Record<string, CategoryMeta> = {
  Food: { icon: Utensils, color: '#f97316' },
  Rent: { icon: Home, color: '#6366f1' },
  Utilities: { icon: Zap, color: '#eab308' },
  Transportation: { icon: Car, color: '#0ea5e9' },
  Shopping: { icon: ShoppingBag, color: '#ec4899' },
  Health: { icon: HeartPulse, color: '#ef4444' },
  Entertainment: { icon: Film, color: '#a855f7' },
  Other: { icon: Sparkles, color: '#64748b' },
};

export const categoryMeta = (name: string): CategoryMeta => META[name] ?? META.Other;

export const initials = (name?: string) =>
  (name || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?';
