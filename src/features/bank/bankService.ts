import { API } from '@/features/auth/authService';
import type { Expense } from '@/features/expenses/expenseService';

export type BankConnection = { id: number; name: string; needsLogin: boolean; lastSyncedAt: string | null; balancesAt?: string | null };
export type BankStatus = { enabled: boolean; connections: BankConnection[] };
/** `preparing`: the bank is still gathering history, so ask again shortly. */
export type BankSync = { added: Expense[]; removed: number; preparing: boolean; connections: BankConnection[] };

export const getBankStatus = async () => (await API.get<BankStatus>('bank')).data;
export const connectBank = async (publicToken: string, institutionId: string, institutionName: string, investments = false) =>
  (await API.post<BankStatus>('bank/connect', { publicToken, institutionId, institutionName, investments })).data;
export const syncBanks = async (force = false) => (await API.post<BankSync>('bank/sync', null, { params: { force } })).data;
export const disconnectBank = async (id: number) => (await API.delete<BankStatus>(`bank/${id}`)).data;
/** Pass a connection to repair its sign-in instead of adding a bank. */
export const getLinkToken = async (connectionId?: number, investments = false) =>
  (await API.post<{ linkToken: string }>('bank/link-token', null, { params: { connectionId, investments } })).data.linkToken;
