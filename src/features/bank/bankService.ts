import { API } from '@/features/auth/authService';
import type { Expense } from '@/features/expenses/expenseService';

export type BankConnection = { id: number; name: string; needsLogin: boolean; lastSyncedAt: string | null };
export type BankStatus = { enabled: boolean; connections: BankConnection[] };
/** `preparing`: the bank is still gathering history, so ask again shortly. */
export type BankSync = { added: Expense[]; moneyIn?: number; removed: number; preparing: boolean; connections: BankConnection[] };

export const getBankStatus = async () => (await API.get<BankStatus>('bank')).data;
export const connectBank = async (publicToken: string, institutionId: string, institutionName: string) =>
  (await API.post<BankStatus>('bank/connect', { publicToken, institutionId, institutionName })).data;
export const syncBanks = async (force = false) => (await API.post<BankSync>('bank/sync', null, { params: { force } })).data;
export const disconnectBank = async (id: number) => (await API.delete<BankStatus>(`bank/${id}`)).data;
/** Pass a connection to repair its sign-in instead of adding a bank. */
export const getLinkToken = async (connectionId?: number) =>
  (await API.post<{ linkToken: string }>('bank/link-token', null, { params: { connectionId } })).data.linkToken;
