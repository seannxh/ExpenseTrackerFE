import { API } from '@/features/auth/authService';

/* Profiles, assets and privacy. Accounts are private: another person's profile only opens when you follow each other. */

export type AssetType = 'CASH' | 'RETIREMENT' | 'INVESTMENT' | 'VEHICLE' | 'HOME' | 'OTHER' | 'CREDIT_CARD' | 'LOAN';
export type FollowStatus = 'SELF' | 'MUTUAL' | 'FOLLOWS_YOU' | 'YOU_FOLLOW' | 'NONE';

/** One asset or debt. The owner also gets the address and loan details; everyone else never does. */
export type Asset = {
  id: number; type: AssetType; name: string; value: number; equity: number; debt: boolean;
  source?: 'MANUAL' | 'PLAID'; showOnProfile?: boolean; address?: string; loanBalance?: number;
  interestRate?: number; paymentsLeft?: number; monthlyPayment?: number; purchaseYear?: number; valuedAt?: string;
};
export type AssetInput = {
  type: AssetType; name: string; value: number; showOnProfile?: boolean; address?: string | null;
  loanBalance?: number | null; interestRate?: number | null; paymentsLeft?: number | null; monthlyPayment?: number | null;
  purchaseYear?: number | null;
};
export type NetWorth = { owned: number; owed: number; netWorth: number; assets: Asset[] };
export type Revalue = { asset: Asset; previousValue: number; low: number | null; high: number | null };
export type Privacy = { photos: boolean; netWorth: boolean; spending: boolean; posts: boolean; comments: boolean };
export type ProfilePost = { id: number; title: string; store: string; price: number | null; createdAt: string };
export type ProfileComment = { id: number; postId: number; postTitle: string; body: string; createdAt: string };

/** A profile page. A missing part is one its owner hides. */
export type Showcase = {
  username: string; followStatus: FollowStatus; visible: boolean; avatarUrl?: string; backgroundUrl?: string;
  netWorth?: number; assets?: Asset[]; monthSpending?: number; posts?: ProfilePost[]; comments?: ProfileComment[];
  privacy?: Privacy;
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
export const revalueAsset = async (id: number) => (await API.post<Revalue>(`assets/${id}/revalue`)).data;
export const getPrivacy = async () => (await API.get<Privacy>('profile/privacy')).data;
export const updatePrivacy = async (p: Partial<Privacy>) => (await API.put<Privacy>('profile/privacy', p)).data;
export const updatePhotos = async (p: { avatarUrl?: string; backgroundUrl?: string }) =>
  (await API.put<Showcase>('profile/photos', p)).data;
