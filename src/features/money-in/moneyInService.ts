import { API } from '@/features/auth/authService';

export const KINDS = ['Pay', 'Deposit', 'Interest', 'Tax refund', 'Other'];
/** Money received. Separate from expenses, so it never changes a spending total. */
export type MoneyIn = { id: number; title: string; amount: number; kind: string; date: string };
export type NewMoneyIn = Omit<MoneyIn, 'id'>;

export const getMoneyIn = async () => (await API.get<MoneyIn[]>('deposits')).data;
export const createMoneyIn = async (m: NewMoneyIn) => (await API.post<MoneyIn>('deposits', m)).data;
export const updateMoneyIn = async (id: number, m: NewMoneyIn) => (await API.put<MoneyIn>(`deposits/${id}`, m)).data;
export const deleteMoneyIn = async (id: number) => { await API.delete(`deposits/${id}`); };
