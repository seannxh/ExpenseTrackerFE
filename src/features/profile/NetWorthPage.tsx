import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Landmark, Plus, RefreshCw } from 'lucide-react';
import { Button, Card, Sheet, Skeleton } from '@/shared/ui';
import { getApiMessage } from '@/shared/errors';
import { formatMoney } from '@/shared/utils';
import { connectBank, getBankStatus, getLinkToken } from '@/features/bank/bankService';
import { openPlaid } from '@/features/bank/plaidLink';
import AssetBubble from './AssetBubble';
import AssetForm from './AssetForm';
import EstimateNote from './EstimateNote';
import { getAssets, syncAssets, type NetWorth } from './profileService';

/** Everything you own and owe in one place: add by hand, or link a 401k, Roth IRA or brokerage through Plaid. */
export default function NetWorthPage() {
  const [worth, setWorth] = useState<NetWorth | null>(null);
  const [plaidOn, setPlaidOn] = useState(false);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<'link' | 'sync' | null>(null);

  const load = () => getAssets().then(setWorth).catch(() => toast.error('Couldn’t load your net worth.'));
  useEffect(() => {
    load();
    getBankStatus().then((s) => setPlaidOn(s.enabled)).catch(() => setPlaidOn(false));
  }, []);

  const sync = async (quiet = false) => {
    setBusy('sync');
    try { setWorth(await syncAssets()); if (!quiet) toast.success('Balances updated'); }
    catch (err) { toast.error(getApiMessage(err, 'Couldn’t update balances right now.')); }
    finally { setBusy(null); }
  };

  const linkInvestments = async () => {
    setBusy('link');
    try {
      const linked = await openPlaid(await getLinkToken(undefined, true));
      if (!linked) return;
      await connectBank(linked.publicToken, linked.institutionId, linked.institutionName, true);
      toast.success(`${linked.institutionName} linked`);
      await sync(true);
    } catch (err) {
      toast.error(getApiMessage(err, err instanceof Error ? err.message : 'Couldn’t link that account.'));
    } finally {
      setBusy(null);
    }
  };

  if (!worth) return <div className="mx-auto max-w-3xl space-y-4"><Skeleton className="h-40" /><Skeleton className="h-48" /></div>;
  const owned = worth.assets.filter((a) => !a.debt);
  const owed = worth.assets.filter((a) => a.debt);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Net worth</h1>
          <p className="mt-1 text-sm text-muted">What you own minus what you owe.</p>
        </div>
        <Button onClick={() => setAdding(true)}><Plus className="h-4 w-4" aria-hidden /> Add</Button>
      </div>

      <Card className="p-6">
        <p className="text-sm text-muted">Estimated net worth</p>
        <p className="mt-1 text-4xl font-extrabold tabular-nums sm:text-5xl">{formatMoney(worth.netWorth)}</p>
        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4 text-sm">
          <div><p className="text-muted">You own</p><p className="text-lg font-bold tabular-nums">{formatMoney(worth.owned)}</p></div>
          <div><p className="text-muted">You owe</p><p className="text-lg font-bold tabular-nums text-danger">{formatMoney(worth.owed)}</p></div>
        </div>
        <EstimateNote className="mt-5" text="These figures are estimates, not exact values. Home values are automated estimates, linked balances can lag by a day, and anything you type in is only as current as your last edit." />
      </Card>

      {plaidOn && (
        <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-brand-soft text-brand"><Landmark className="h-5 w-5" aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Link a 401k, Roth IRA or brokerage</p>
            <p className="text-sm text-muted">Sign in through Plaid and its balance comes in here. Linked banks and cards count too.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" loading={busy === 'sync'} disabled={busy !== null} onClick={() => sync()}><RefreshCw className="h-4 w-4" aria-hidden /> Sync</Button>
            <Button loading={busy === 'link'} disabled={busy !== null} onClick={linkInvestments}>Link</Button>
          </div>
        </Card>
      )}

      <Group title="What you own" empty="Add your savings, retirement, car or home." items={owned} />
      <Group title="What you owe" empty="No debts added. Credit cards and loans go here." items={owed} />

      <Sheet open={adding} onClose={() => setAdding(false)} title="Add an asset or debt">
        <AssetForm onSaved={() => { setAdding(false); load(); }} />
      </Sheet>
    </div>
  );
}

function Group({ title, empty, items }: { title: string; empty: string; items: NetWorth['assets'] }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      {items.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{items.map((a) => <AssetBubble key={a.id} asset={a} clickable />)}</div>
      ) : <p className="text-sm text-muted">{empty}</p>}
    </section>
  );
}
