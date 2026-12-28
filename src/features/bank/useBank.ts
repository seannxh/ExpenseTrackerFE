import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { getApiMessage, getStatus } from '@/shared/errors';
import { connectBank, disconnectBank, getBankStatus, getLinkToken, syncBanks, type BankConnection, type BankStatus } from './bankService';
import { openPlaid } from './plaidLink';

const RETRY_MS = 5000;
const RETRIES = 12; // a new bank can take a minute to hand over its history

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const say = (err: unknown, fallback: string) =>
  toast.error((err instanceof Error && !('isAxiosError' in err) && err.message) || getApiMessage(err, fallback));

export type Bank = BankStatus & {
  busy: boolean;
  connect: (repair?: BankConnection) => Promise<void>;
  checkNow: () => Promise<void>;
  disconnect: (c: BankConnection) => Promise<void>;
};

/** Checks connected banks when the app opens. `onNew` gets the ids that were added; `reload` refreshes the list. */
export function useBank(reload: () => Promise<void>, onNew: (ids: number[]) => void): Bank {
  const [status, setStatus] = useState<BankStatus>({ enabled: false, connections: [] });
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  const show = useRef(onNew);
  useEffect(() => { show.current = onNew; });

  const sync = useCallback(async (force: boolean, waitForHistory = false) => {
    const ids: number[] = [];
    let received = 0;
    for (let i = 0; alive.current; i++) {
      const r = await syncBanks(force);
      if (!alive.current) return ids.length + received;
      setStatus((s) => ({ ...s, connections: r.connections }));
      ids.push(...r.added.flatMap((e) => (e.id === undefined ? [] : [e.id])));
      received += r.moneyIn ?? 0;
      if (r.added.length || r.moneyIn || r.removed) await reload();
      if (!r.preparing || !waitForHistory || i >= RETRIES) break;
      await wait(RETRY_MS);
    }
    if (ids.length) {
      toast.success(`${ids.length} new expense${ids.length === 1 ? '' : 's'} from your bank`, {
        duration: 8000, action: { label: 'Show me', onClick: () => show.current(ids) },
      });
    }
    if (received) toast.success(`${received} deposit${received === 1 ? '' : 's'} added to Money in`);
    return ids.length + received;
  }, [reload]);

  useEffect(() => {
    alive.current = true;
    (async () => {
      try {
        const s = await getBankStatus();
        if (!alive.current) return;
        setStatus(s);
        if (s.enabled && s.connections.length) await sync(false);
      } catch (err) {
        console.warn('[bank] check failed', getStatus(err)); // the rest of the app works without it
      }
    })();
    return () => { alive.current = false; };
  }, [sync]);

  const run = async (work: () => Promise<void>, fallback: string) => {
    setBusy(true);
    try { await work(); } catch (err) { say(err, fallback); } finally { setBusy(false); }
  };

  return {
    ...status,
    busy,
    connect: (repair) => run(async () => {
      const linked = await openPlaid(await getLinkToken(repair?.id));
      if (!linked) return;
      if (!repair) setStatus(await connectBank(linked.publicToken, linked.institutionId, linked.institutionName));
      toast.success(repair ? `${repair.name} is connected again` : `${linked.institutionName} is connected. Looking for recent purchases…`);
      if (!(await sync(true, true)) && !repair) toast.info('No purchases yet. New ones will appear here once your bank shares them.');
    }, 'Couldn’t connect your bank. Please try again.'),
    checkNow: () => run(async () => {
      if (!(await sync(true))) toast.info('You’re up to date. Purchases show up once they’ve cleared.');
    }, 'Couldn’t check your bank. Please try again.'),
    disconnect: (c) => run(async () => {
      setStatus(await disconnectBank(c.id));
      toast.success(`${c.name} was disconnected`);
    }, 'Couldn’t disconnect your bank. Please try again.'),
  };
}
