import { Bitcoin, Car, CreditCard, House, Landmark, Package, PiggyBank, Receipt, TrendingUp, type LucideIcon } from 'lucide-react';
import type { WalletChain, Asset, AssetType, FollowStatus } from './profileService';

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

/** Networks a wallet address can be read from, and what each covers. */
export const WALLET_CHAINS: { chain: WalletChain; label: string; covers: string; placeholder: string }[] = [
  { chain: 'BITCOIN', label: 'Bitcoin', covers: 'BTC', placeholder: 'bc1q…' },
  { chain: 'EVM', label: 'Ethereum and EVM chains', covers: 'ETH, BNB, POL, AVAX and top tokens like USDT, USDC, LINK, SHIB, PEPE', placeholder: '0x…' },
  { chain: 'SOLANA', label: 'Solana', covers: 'SOL and top tokens like USDC, JUP, BONK, WIF', placeholder: 'Your Solana address' },
  { chain: 'LITECOIN', label: 'Litecoin', covers: 'LTC', placeholder: 'ltc1…' },
  { chain: 'DOGECOIN', label: 'Dogecoin', covers: 'DOGE', placeholder: 'D…' },
  { chain: 'XRP', label: 'XRP', covers: 'XRP', placeholder: 'r…' },
  { chain: 'TRON', label: 'Tron', covers: 'TRX, USDT, USDC', placeholder: 'T…' },
  { chain: 'CARDANO', label: 'Cardano', covers: 'ADA', placeholder: 'addr1…' },
];

/** Splits an older one-line address like "123 Main St, Houston, TX 77002" into its parts, as well as it can. */
export function splitAddress(address: string | undefined | null) {
  const parts = (address ?? '').split(',').map((p) => p.trim()).filter(Boolean);
  const out = { street: parts[0] ?? '', city: '', state: '', zip: '' };
  if (parts.length >= 3) out.city = parts[parts.length - 2];
  const tail = parts.length >= 2 ? parts[parts.length - 1] : '';
  const m = tail.match(/^([A-Za-z]{2})\s*(\d{5}(?:-\d{4})?)?$/);
  if (m) { out.state = m[1].toUpperCase(); out.zip = m[2] ?? ''; }
  else if (parts.length === 2) out.city = tail;
  return out;
}
