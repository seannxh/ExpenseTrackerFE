import { API } from '@/features/auth/authService';

/* Profiles, assets and privacy. Accounts are private: another person's profile only opens when you follow each other. */

export type AssetType = 'CASH' | 'RETIREMENT' | 'INVESTMENT' | 'VEHICLE' | 'HOME' | 'OTHER' | 'CRYPTO' | 'CREDIT_CARD' | 'LOAN';
export type FollowStatus = 'SELF' | 'MUTUAL' | 'FOLLOWS_YOU' | 'YOU_FOLLOW' | 'NONE';

/** One asset or debt. The owner also gets the address and loan details; everyone else never does. */
export type HomeType = 'SINGLE_FAMILY' | 'TOWNHOUSE' | 'CONDO' | 'MULTI_FAMILY' | 'MANUFACTURED' | 'APARTMENT' | 'LAND';
export const HOME_TYPES: { value: HomeType; label: string }[] = [
  { value: 'SINGLE_FAMILY', label: 'House (single family)' },
  { value: 'TOWNHOUSE', label: 'Townhouse' },
  { value: 'CONDO', label: 'Condo' },
  { value: 'MULTI_FAMILY', label: 'Duplex or multi-family' },
  { value: 'MANUFACTURED', label: 'Manufactured or mobile home' },
  { value: 'APARTMENT', label: 'Apartment building' },
  { value: 'LAND', label: 'Land' },
];

export type Asset = {
  id: number; type: AssetType; name: string; value: number; equity: number; debt: boolean;
  source?: 'MANUAL' | 'PLAID'; showOnProfile?: boolean; address?: string; loanBalance?: number;
  interestRate?: number; paymentsLeft?: number; monthlyPayment?: number; purchaseYear?: number; valuedAt?: string;
  imageUrl?: string; color?: string; bedrooms?: number; bathrooms?: number; squareFeet?: number;
  /** House, townhouse, condo and so on. Sent with the value estimate; missing means not picked. */
  homeType?: HomeType | null;
  /** When an uploaded photo last changed; missing when the asset has none. */
  photoUpdatedAt?: string | null;
  loanTermYears?: number; loanOriginal?: number; loanStart?: string;
  coinId?: string; coinSymbol?: string; quantity?: number; costBasis?: number;
  walletAddress?: string; walletChain?: WalletChain; holdings?: Holding[];
  street?: string; unit?: string; city?: string; state?: string; zip?: string;
};
export type WalletChain = 'BITCOIN' | 'EVM' | 'SOLANA' | 'LITECOIN' | 'DOGECOIN' | 'XRP' | 'TRON' | 'CARDANO';
/** One coin found in a linked wallet, with today's dollar value. */
export type Holding = { coinId: string; symbol: string; network: string; amount: number; usd: number };
export type AssetInput = {
  type: AssetType; name: string; value: number; showOnProfile?: boolean; address?: string | null;
  loanBalance?: number | null; interestRate?: number | null; paymentsLeft?: number | null; monthlyPayment?: number | null;
  purchaseYear?: number | null; imageUrl?: string | null; color?: string | null; bedrooms?: number | null;
  bathrooms?: number | null; squareFeet?: number | null; homeType?: HomeType | null; loanTermYears?: number | null; loanOriginal?: number | null;
  loanStart?: string | null; coinId?: string | null; coinSymbol?: string | null; quantity?: number | null; costBasis?: number | null;
  walletAddress?: string | null; walletChain?: WalletChain | null;
  street?: string | null; unit?: string | null; city?: string | null; state?: string | null; zip?: string | null;
};
export type NetWorth = { owned: number; owed: number; netWorth: number; assets: Asset[] };
/** A fresh estimate. Your own value stays until you choose to use it. */
export type Revalue = { asset: Asset; estimate: number; low: number | null; high: number | null; matchedAddress: string | null };
export type Privacy = { photos: boolean; netWorth: boolean; spending: boolean; posts: boolean; comments: boolean; level: boolean };
export type ProfilePost = { id: number; title: string; store: string; price: number | null; hasImage: boolean; createdAt: string };
export type Level = { number: number; name: string; nextAt: number | null };
export type Badge = { id: string; name: string; description: string };
/** daysToGo is null while nothing is being saved, or once it's reached. */
export type Goal = { id: number; title: string; targetAmount: number; savedAmount: number; imageUrl: string | null; percent: number; daysToGo: number | null; achievedAt: string | null };
export type GoalInput = { title: string; targetAmount: number; savedAmount: number; imageUrl: string };
export type Progress = {
  monthIncome: number; monthSpending: number; monthSaved: number; percentSaved: number | null; monthlyPace: number;
  streakMonths: number; goalsHit: number; points: number; level: Level; badges: Badge[];
};
export type ProfileComment = { id: number; postId: number; postTitle: string; body: string; createdAt: string };

/** A profile page. A missing part is one its owner hides. */
export type Showcase = {
  username: string; followStatus: FollowStatus; visible: boolean; avatarUrl?: string; backgroundUrl?: string;
  netWorth?: number; assets?: Asset[]; monthSpending?: number; posts?: ProfilePost[]; comments?: ProfileComment[];
  privacy?: Privacy; followers?: number; following?: number; percentSaved?: number; level?: Level; badges?: Badge[];
  goals?: Goal[]; avatarPhoto?: boolean; coverPhoto?: boolean;
};

const at = (u: string) => encodeURIComponent(u.replace(/^@/, ''));

export const getShowcase = async (username: string, signal?: AbortSignal) =>
  (await API.get<Showcase>(`people/${at(username)}/showcase`, { signal })).data;
export const getAssets = async (signal?: AbortSignal) => (await API.get<NetWorth>('assets', { signal })).data;
export const createAsset = async (a: AssetInput) => (await API.post<Asset>('assets', a)).data;
export const updateAsset = async (id: number, a: AssetInput) => (await API.put<Asset>(`assets/${id}`, a)).data;
export const deleteAsset = async (id: number) => { await API.delete(`assets/${id}`); };
/** Pulls in balances from linked banks, 401k, Roth IRA and brokerage accounts. */
export const syncAssets = async () => (await API.post<NetWorth>('assets/sync')).data;
/** Re-reads crypto wallets and prices; slower, so the page calls it after showing saved values. */
export const refreshCrypto = async () => (await API.post<NetWorth>('assets/crypto/refresh')).data;
export const revalueAsset = async (id: number) => (await API.post<Revalue>(`assets/${id}/revalue`)).data;
/** Uploads a profile picture or cover photo (already shrunk in the browser). */
export const uploadPhoto = async (kind: 'avatar' | 'cover', image: Blob) => {
  const form = new FormData();
  form.append('image', image, `${kind}.jpg`);
  return (await API.post<Showcase>(`profile/photo/${kind}`, form, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
};
export const removePhoto = async (kind: 'avatar' | 'cover') => { await API.delete(`profile/photo/${kind}`); };
export const fetchPhoto = async (username: string, kind: 'avatar' | 'cover') =>
  (await API.get<Blob>(`people/${at(username)}/photo/${kind}`, { responseType: 'blob' })).data;
export type Coin = { id: string; name: string; symbol: string; thumb: string | null };
export const searchCoins = async (q: string, signal?: AbortSignal) => (await API.get<Coin[]>('crypto/search', { params: { q }, signal })).data;
export const findCarPhoto = async (id: number) => (await API.post<Asset>(`assets/${id}/photo`)).data;
export const getProgress = async () => (await API.get<Progress>('progress')).data;
export const getGoals = async () => (await API.get<Goal[]>('goals')).data;
export const createGoal = async (g: GoalInput) => (await API.post<Goal>('goals', g)).data;
export const updateGoal = async (id: number, g: GoalInput) => (await API.put<Goal>(`goals/${id}`, g)).data;
export const deleteGoal = async (id: number) => { await API.delete(`goals/${id}`); };
export const follow = async (username: string) => { await API.post(`people/${at(username)}/follow`); };
export const unfollow = async (username: string) => { await API.delete(`people/${at(username)}/follow`); };
export const getPrivacy = async () => (await API.get<Privacy>('profile/privacy')).data;
export const updatePrivacy = async (p: Partial<Privacy>) => (await API.put<Privacy>('profile/privacy', p)).data;
export const updatePhotos = async (p: { avatarUrl?: string; backgroundUrl?: string }) =>
  (await API.put<Showcase>('profile/photos', p)).data;

/** One person in a followers or following list; iFollow says whether you follow them. */
export type FollowPerson = { username: string; iFollow: boolean };
export type FollowList = { people: FollowPerson[]; page: number; last: boolean };
export type FollowListKind = 'followers' | 'following';

/** 50 people a page. The server only answers for your own profile or someone you follow each other with. */
export const getFollowList = async (username: string, kind: FollowListKind, page = 0, signal?: AbortSignal) =>
  (await API.get<FollowList>(`people/${at(username)}/${kind}`, { params: { page }, signal })).data;

/** Your own photo of a home or car. The server takes JPEG, PNG or WebP up to 1.5 MB. */
export const uploadAssetPhoto = async (id: number, image: Blob) => {
  const form = new FormData();
  form.append('image', image, 'photo.jpg');
  return (await API.post<Asset>(`assets/${id}/image`, form, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
};
export const removeAssetPhoto = async (id: number) => (await API.delete<Asset>(`assets/${id}/image`)).data;
/** Without a username it's your own asset; with one, it's someone's profile and follows the asset's sharing rule. */
export const fetchAssetPhoto = async (id: number, username?: string) =>
  (await API.get<Blob>(username ? `people/${at(username)}/assets/${id}/image` : `assets/${id}/image`, { responseType: 'blob' })).data;

/** One day's net worth, saved on the server for the chart. */
export type NetWorthPoint = { day: string; owned: number; owed: number; net: number };
export type HistoryRange = 'month' | 'year' | 'all';
export const getNetWorthHistory = async (range: HistoryRange, signal?: AbortSignal) =>
  (await API.get<NetWorthPoint[]>('assets/history', { params: { range }, signal })).data;
