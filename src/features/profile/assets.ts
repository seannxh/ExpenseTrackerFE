import { Bitcoin, Car, CreditCard, House, Landmark, Package, PiggyBank, Receipt, TrendingUp, type LucideIcon } from 'lucide-react';
import type { Asset, AssetType, FollowStatus } from './profileService';

export const ASSET_TYPES: { type: AssetType; label: string; icon: LucideIcon; example: string }[] = [
  { type: 'CASH', label: 'Bank & savings', icon: PiggyBank, example: 'Chase savings' },
  { type: 'RETIREMENT', label: 'Retirement', icon: Landmark, example: 'Roth IRA' },
  { type: 'INVESTMENT', label: 'Investments', icon: TrendingUp, example: 'Brokerage' },
  { type: 'VEHICLE', label: 'Car', icon: Car, example: '2021 Lexus IS 350' },
  { type: 'HOME', label: 'Home', icon: House, example: 'Our house' },
  { type: 'OTHER', label: 'Other', icon: Package, example: 'Watch collection' },
  { type: 'CRYPTO', label: 'Crypto', icon: Bitcoin, example: 'Ethereum' },
  { type: 'CREDIT_CARD', label: 'Credit card', icon: CreditCard, example: 'Visa' },
  { type: 'LOAN', label: 'Loan', icon: Receipt, example: 'Student loan' },
];

export const assetType = (t: AssetType) => ASSET_TYPES.find((a) => a.type === t) ?? ASSET_TYPES.find((a) => a.type === 'OTHER')!;
export const isDebtType = (t: AssetType) => t === 'CREDIT_CARD' || t === 'LOAN';
export const canHaveLoan = (t: AssetType) => t === 'HOME' || t === 'VEHICLE';

/** Owned minus owed, the way the server adds it up. */
export function netWorthOf(assets: Pick<Asset, 'type' | 'value' | 'loanBalance'>[]) {
  return assets.reduce((sum, a) => sum + (isDebtType(a.type) ? -a.value : a.value - (a.loanBalance ?? 0)), 0);
}

/** How long until a loan is paid off, as "12 years 4 months". */
export function payoffText(paymentsLeft: number) {
  const years = Math.floor(paymentsLeft / 12);
  const months = paymentsLeft % 12;
  const part = (n: number, w: string) => (n ? `${n} ${w}${n === 1 ? '' : 's'}` : '');
  return [part(years, 'year'), part(months, 'month')].filter(Boolean).join(' ') || 'Paid off';
}

export const FOLLOW_LABEL: Record<FollowStatus, string> = {
  SELF: 'You', MUTUAL: 'You follow each other', FOLLOWS_YOU: 'Follows you', YOU_FOLLOW: 'You follow them', NONE: 'Not following',
};
