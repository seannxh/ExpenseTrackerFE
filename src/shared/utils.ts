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

/** Six kinds of spending. Colour belongs to the kind, so it means the same thing on every screen. */
export const FAMILIES = {
  home: 'Home', food: 'Food', travel: 'Getting around', fun: 'Fun', care: 'Health and family', money: 'Money',
} as const;
export type Family = keyof typeof FAMILIES;
export const familyColor = (f: Family) => `var(--fam-${f})`;

export type CategoryMeta = { icon: LucideIcon; family: Family };

/**
 * Categories the backend accepts (ExpenseServiceImplement.ALLOWED_CATEGORIES). Anything else is rejected with a 400,
 * so the form must only offer these. Unknown categories coming from the API still render (fallback below).
 */
/** Where money received comes from (ExpenseServiceImplement.INCOME_CATEGORIES). Only for income rows. */
export const INCOME_SOURCES = ['Paycheck', 'Side Income', 'Interest', 'Gift Received', 'Other Income'];

export const CATEGORIES = [
  'Food', 'Groceries', 'Dining Out', 'Rent', 'Mortgage', 'Utilities', 'Internet', 'Phone', 'Transport', 'Gas',
  'Public Transit', 'Car Maintenance', 'Home Maintenance', 'Healthcare', 'Insurance', 'Entertainment', 'Subscriptions',
  'Travel', 'Gym', 'Clothing', 'Personal Care', 'Pets', 'Gifts', 'Charity', 'Education', 'Student Loan',
  'Credit Card Payment', 'Childcare', 'Taxes', 'Savings', 'Investments', 'Emergency Fund', 'Other',
];

const META: Record<string, CategoryMeta> = {
  Food: { icon: Utensils, family: 'food' },
  Groceries: { icon: ShoppingCart, family: 'food' },
  'Dining Out': { icon: Utensils, family: 'food' },
  Rent: { icon: Home, family: 'home' },
  Mortgage: { icon: Home, family: 'home' },
  Utilities: { icon: Zap, family: 'home' },
  Internet: { icon: Wifi, family: 'home' },
  Phone: { icon: Smartphone, family: 'home' },
  Transport: { icon: Car, family: 'travel' },
  Gas: { icon: Fuel, family: 'travel' },
  'Public Transit': { icon: Bus, family: 'travel' },
  'Car Maintenance': { icon: Wrench, family: 'travel' },
  'Home Maintenance': { icon: Hammer, family: 'home' },
  Healthcare: { icon: HeartPulse, family: 'care' },
  Insurance: { icon: ShieldCheck, family: 'money' },
  Entertainment: { icon: Film, family: 'fun' },
  Subscriptions: { icon: Repeat, family: 'fun' },
  Travel: { icon: Plane, family: 'travel' },
  Gym: { icon: Dumbbell, family: 'care' },
  Clothing: { icon: Shirt, family: 'fun' },
  'Personal Care': { icon: Sparkles, family: 'care' },
  Pets: { icon: PawPrint, family: 'care' },
  Gifts: { icon: Gift, family: 'fun' },
  Charity: { icon: Heart, family: 'money' },
  Education: { icon: GraduationCap, family: 'care' },
  'Student Loan': { icon: GraduationCap, family: 'money' },
  'Credit Card Payment': { icon: CreditCard, family: 'money' },
  Childcare: { icon: Baby, family: 'care' },
  Taxes: { icon: Landmark, family: 'money' },
  Savings: { icon: PiggyBank, family: 'money' },
  Investments: { icon: TrendingUp, family: 'money' },
  'Emergency Fund': { icon: LifeBuoy, family: 'money' },
  Other: { icon: Sparkles, family: 'money' },
};

export const categoryMeta = (name: string): CategoryMeta => META[name] ?? META.Other;

export const initials = (name?: string) =>
  (name || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?';
