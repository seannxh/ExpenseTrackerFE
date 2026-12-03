import {
  Utensils, Home, Zap, Car, Sparkles, HeartPulse, Film, ShoppingCart, Wifi, Smartphone, Fuel, Bus, Wrench, Repeat,
  Plane, Dumbbell, ShieldCheck, PiggyBank, TrendingUp, LifeBuoy, GraduationCap, CreditCard, Baby, Shirt, PawPrint,
  Gift, Heart, Landmark, Hammer, type LucideIcon,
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

/**
 * Categories the backend accepts (ExpenseServiceImplement.ALLOWED_CATEGORIES). Anything else is rejected with a 400,
 * so the form must only offer these. Unknown categories coming from the API still render (fallback below).
 */
export const CATEGORIES = [
  'Food', 'Groceries', 'Dining Out', 'Rent', 'Mortgage', 'Utilities', 'Internet', 'Phone', 'Transport', 'Gas',
  'Public Transit', 'Car Maintenance', 'Home Maintenance', 'Healthcare', 'Insurance', 'Entertainment', 'Subscriptions',
  'Travel', 'Gym', 'Clothing', 'Personal Care', 'Pets', 'Gifts', 'Charity', 'Education', 'Student Loan',
  'Credit Card Payment', 'Childcare', 'Taxes', 'Savings', 'Investments', 'Emergency Fund', 'Other',
];

const META: Record<string, CategoryMeta> = {
  Food: { icon: Utensils, color: '#f97316' },
  Groceries: { icon: ShoppingCart, color: '#22c55e' },
  'Dining Out': { icon: Utensils, color: '#fb923c' },
  Rent: { icon: Home, color: '#6366f1' },
  Mortgage: { icon: Home, color: '#4f46e5' },
  Utilities: { icon: Zap, color: '#eab308' },
  Internet: { icon: Wifi, color: '#06b6d4' },
  Phone: { icon: Smartphone, color: '#14b8a6' },
  Transport: { icon: Car, color: '#0ea5e9' },
  Gas: { icon: Fuel, color: '#f59e0b' },
  'Public Transit': { icon: Bus, color: '#38bdf8' },
  'Car Maintenance': { icon: Wrench, color: '#64748b' },
  'Home Maintenance': { icon: Hammer, color: '#78716c' },
  Healthcare: { icon: HeartPulse, color: '#ef4444' },
  Insurance: { icon: ShieldCheck, color: '#10b981' },
  Entertainment: { icon: Film, color: '#a855f7' },
  Subscriptions: { icon: Repeat, color: '#8b5cf6' },
  Travel: { icon: Plane, color: '#3b82f6' },
  Gym: { icon: Dumbbell, color: '#f43f5e' },
  Clothing: { icon: Shirt, color: '#ec4899' },
  'Personal Care': { icon: Sparkles, color: '#d946ef' },
  Pets: { icon: PawPrint, color: '#a16207' },
  Gifts: { icon: Gift, color: '#e11d48' },
  Charity: { icon: Heart, color: '#fb7185' },
  Education: { icon: GraduationCap, color: '#0284c7' },
  'Student Loan': { icon: GraduationCap, color: '#0369a1' },
  'Credit Card Payment': { icon: CreditCard, color: '#7c3aed' },
  Childcare: { icon: Baby, color: '#f472b6' },
  Taxes: { icon: Landmark, color: '#475569' },
  Savings: { icon: PiggyBank, color: '#16a34a' },
  Investments: { icon: TrendingUp, color: '#059669' },
  'Emergency Fund': { icon: LifeBuoy, color: '#dc2626' },
  Other: { icon: Sparkles, color: '#64748b' },
};

export const categoryMeta = (name: string): CategoryMeta => META[name] ?? META.Other;

export const initials = (name?: string) =>
  (name || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?';
