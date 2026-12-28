import { API } from '@/features/auth/authService';

/** A charge that repeats every month, as the backend detected it from the user's expenses. */
export type UpcomingSubscription = { title: string; amount: number; category: string; nextCharge: string };

/** Subscriptions expected to renew in the next month, soonest first. */
export const getUpcomingSubscriptions = async (signal?: AbortSignal) =>
  (await API.get<UpcomingSubscription[]>('alerts/subscriptions', { signal })).data;
