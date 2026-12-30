import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { getSessionUser } from '@/features/auth/session';
import { refreshBalances } from '@/features/bank/balances';
import { connectBank, getBankStatus, getLinkToken, type BankConnection, type BankStatus } from '@/features/bank/bankService';
import { openPlaid } from '@/features/bank/plaidLink';
import { isDemo } from '@/demo/flag';
import { getApiMessage } from '@/shared/errors';
import { readSaved, writeSaved } from '@/shared/savedNumbers';
import { getAssets, refreshCrypto, syncAssets, type NetWorth } from './profileService';

/** Your own net worth and linked accounts. While `mine` is false (someone else's profile) it asks for nothing. */
export function useNetWorth(mine: boolean) {
  const email = getSessionUser()?.email;
  // The last net worth this device loaded shows at once; fresh numbers replace it when they arrive.
  const [saved] = useState(() => (isDemo || !mine ? null : readSaved<NetWorth>('netWorth', email)));
  const [worth, setWorth] = useState<NetWorth | null>(saved?.data ?? null);
  const [savedAt, setSavedAt] = useState<string | null>(saved?.at ?? null);
  const [failed, setFailed] = useState(false);
  const [bank, setBank] = useState<BankStatus>({ enabled: false, connections: [] });
  const [updating, setUpdating] = useState(false);
  const [busy, setBusy] = useState<'link' | 'sync' | null>(null);
  const turn = useRef(0); // a slow answer to an earlier question must not replace a newer one

  const show = useCallback((w: NetWorth) => {
    setWorth(w);
    setSavedAt(null);
    setFailed(false);
    if (!isDemo) writeSaved('netWorth', email, w);
  }, [email]);

  /** Saved values first (fast), then linked balances, then crypto at today's prices. */
  const load = useCallback(async () => {
    const mineIs = ++turn.current;
    const current = () => mineIs === turn.current;
    let latest: NetWorth;
    try {
      latest = await getAssets();
      if (!current()) return;
      show(latest);
    } catch {
      if (current()) { setFailed(true); toast.error('Couldn’t load your net worth.'); }
      return;
    }
    try {
      const status = await getBankStatus();
      if (!current()) return;
      setBank(status);
      if (status.enabled && status.connections.length) {
        setUpdating(true);
        const fresh = await refreshBalances();
        if (!current()) return;
        if (fresh) show(latest = fresh);
        setBank(await getBankStatus());
      }
    } catch { /* the last balances stay, with the time they're from */ }
    finally { if (current()) setUpdating(false); }
    if (current() && latest.assets.some((a) => a.type === 'CRYPTO')) refreshCrypto().then((w) => { if (current()) show(w); }, () => {});
  }, [show]);

  useEffect(() => {
    if (mine) load();
    return () => { turn.current++; };
  }, [mine, load]);

  const run = async (what: 'link' | 'sync', work: () => Promise<void>, fallback: string) => {
    setBusy(what);
    try { await work(); }
    catch (err) { toast.error(getApiMessage(err, err instanceof Error && !('isAxiosError' in err) ? err.message : fallback)); }
    finally { setBusy(null); }
  };

  const readNow = async () => {
    turn.current++;
    setUpdating(false);
    show(await syncAssets());
    setBank(await getBankStatus());
  };

  return {
    worth, savedAt, failed, bank, updating, busy, reload: load,
    sync: () => run('sync', async () => { await readNow(); toast.success('Balances are up to date'); }, 'Couldn’t update balances right now.'),
    /** Pass a login to sign in to it again; without one, links a 401k, IRA or brokerage. */
    link: (repair?: BankConnection) => run('link', async () => {
      const linked = await openPlaid(await getLinkToken(repair?.id, !repair));
      if (!linked) return;
      if (!repair) await connectBank(linked.publicToken, linked.institutionId, linked.institutionName, true);
      toast.success(repair ? `${repair.name} is connected again` : `${linked.institutionName} linked`);
      await readNow();
    }, 'Couldn’t link that account.'),
  };
}

export type MyNetWorth = ReturnType<typeof useNetWorth>;
