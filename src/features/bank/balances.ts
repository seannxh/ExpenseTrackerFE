import { API } from '@/features/auth/authService';
import type { NetWorth } from '@/features/profile/profileService';
import { getBankStatus } from './bankService';

let running: Promise<NetWorth | null> | null = null;

/**
 * Reads linked balances in the background, when the app opens and when someone opens their profile. The server skips
 * a login it read in the last few minutes. Goes through `request`, which shows no loading screen. Null when nothing is linked.
 */
export const refreshBalances = () => {
  running ??= (async () => {
    const bank = await getBankStatus();
    if (!bank.enabled || !bank.connections.length) return null;
    return (await API.request<NetWorth>({ method: 'post', url: 'assets/sync', params: { force: false } })).data;
  })().finally(() => { running = null; });
  return running;
};
