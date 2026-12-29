import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Check, Landmark, Plus, RefreshCw } from 'lucide-react';
import { Button, Card, Sheet, Skeleton } from '@/shared/ui';
import { getApiMessage } from '@/shared/errors';
import { formatMoney } from '@/shared/utils';
import { connectBank, getBankStatus, getLinkToken } from '@/features/bank/bankService';
import { openPlaid } from '@/features/bank/plaidLink';
import AssetBubble from './AssetBubble';
import AssetForm from './AssetForm';
import EstimateNote from './EstimateNote';
import NetWorthChart from './NetWorthChart';
import { getAssets, refreshCrypto, syncAssets, type NetWorth } from './profileService';
import { getSessionUser } from '@/features/auth/session';
import { readSaved, writeSaved } from '@/shared/savedNumbers';
import { isDemo } from '@/demo/flag';

/** Everything you own and owe in one place: add by hand, or link a 401k, Roth IRA or brokerage through Plaid. */
export default function NetWorthPage() {
  const email = getSessionUser()?.email;
  // The last net worth this device loaded shows at once; fresh numbers replace it when they arrive.
  const [saved] = useState(() => (isDemo ? null : readSaved<NetWorth>('netWorth', email)));
  const [worth, setWorthState] = useState<NetWorth | null>(saved?.data ?? null);
  const [savedAt, setSavedAt] = useState<string | null>(saved?.at ?? null);
  const setWorth = (w: NetWorth) => {
    setWorthState(w);
    setSavedAt(null);
    if (!isDemo) writeSaved('netWorth', email, w);
  };
  const [plaidOn, setPlaidOn] = useState(false);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<'link' | 'sync' | null>(null);
  const [synced, setSynced] = useState(false);

  // Saved values first (fast), then crypto at today's prices if there's any.
  const load = () => getAssets().then((w) => {
    setWorth(w);
    if (w.assets.some((a) => a.type === 'CRYPTO')) refreshCrypto().then(setWorth).catch(() => {});
  }).catch(() => toast.error('Couldn’t load your net worth.'));
  useEffect(() => {
    load();
    getBankStatus().then((s) => setPlaidOn(s.enabled)).catch(() => setPlaidOn(false));
  }, []);

  const sync = async (quiet = false) => {
    setBusy('sync');
    try {
      setWorth(await syncAssets());
      if (!quiet) { setSynced(true); setTimeout(() => setSynced(false), 2000); }
    }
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
          <p className="mt-1 text-sm text-muted">Your assets minus your loans and cards.</p>
          {savedAt && <p role="status" className="mt-1 text-xs text-muted">Showing numbers from {new Date(savedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} while the latest load.</p>}
        </div>
        <Button onClick={() => setAdding(true)}><Plus className="h-4 w-4" aria-hidden /> Add</Button>
      </div>

      <Card className="p-6">
        <p className="text-sm text-muted">Estimated net worth</p>
        <p className="mt-1 text-4xl font-extrabold tabular-nums sm:text-5xl">{formatMoney(worth.netWorth)}</p>
        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4 text-sm">
          <div><p className="text-muted">Assets</p><p className="text-lg font-bold tabular-nums">{formatMoney(worth.owned)}</p></div>
          <div><p className="text-muted">Loans &amp; cards</p><p className="text-lg font-bold tabular-nums text-danger">{formatMoney(worth.owed)}</p></div>
        </div>
        <EstimateNote className="mt-5" text="These figures are estimates, not exact values. Home values are automated estimates, linked balances can lag by a day, and anything you type in is only as current as your last edit." />
      </Card>

      <NetWorthChart refreshKey={savedAt ? null : worth.netWorth} />

      {plaidOn && (
        <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-brand-soft text-brand"><Landmark className="h-5 w-5" aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Link a 401k, Roth IRA or brokerage</p>
            <p className="text-sm text-muted">Sign in through Plaid and its balance comes in here. Linked banks and cards count too.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" loading={busy === 'sync'} disabled={busy !== null} onClick={() => sync()}>{synced ? <><Check className="h-4 w-4 text-success" aria-hidden /> Synced</> : busy === 'sync' ? 'Syncing…' : <><RefreshCw className="h-4 w-4" aria-hidden /> Sync</>}</Button>
            <Button loading={busy === 'link'} disabled={busy !== null} onClick={linkInvestments}>Link</Button>
          </div>
        </Card>
      )}

      {owned.some((a) => a.type === 'CRYPTO') && <CryptoCard items={owned.filter((a) => a.type === 'CRYPTO')} />}

      <Group title="Assets" empty="Add your savings, retirement, car or home." items={owned} />
      <Group title="Loans & cards" empty="No loans or cards added yet." items={owed} />

      <Sheet open={adding} onClose={() => setAdding(false)} title="Add an asset or debt">
        <AssetForm onSaved={() => { setAdding(false); load(); }} />
      </Sheet>
    </div>
  );
}

/** Each coin you hold, what it's worth at today's price, and how far up or down it is from what you paid. */
function CryptoCard({ items }: { items: NetWorth['assets'] }) {
  return (
    <Card className="p-5">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-lg font-bold">Crypto</h2>
        <p className="text-xs text-muted">Live prices from CoinGecko</p>
      </div>
      <ul className="divide-y divide-line">
        {items.map((a) => {
          const gain = a.costBasis != null ? a.value - a.costBasis : null;
          return (
            <li key={a.id}>
              <Link to={`/profile/assets/${a.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:opacity-80">
                <div className="min-w-0"><p className="truncate font-semibold">{a.name}</p><p className="truncate text-sm text-muted">{a.holdings ? (a.holdings.length ? a.holdings.slice(0, 4).map((h) => h.symbol).filter((s, i, all) => all.indexOf(s) === i).join(', ') + (a.holdings.length > 4 ? ` +${a.holdings.length - 4} more` : '') : 'Empty wallet') : `${a.quantity} ${a.coinSymbol}`}</p></div>
                <div className="text-right">
                  <p className="font-bold tabular-nums">{formatMoney(a.value)}</p>
                  {gain != null && <p className={`text-xs font-semibold tabular-nums ${gain >= 0 ? 'text-success' : 'text-danger'}`}>{gain >= 0 ? '+' : '−'}{formatMoney(Math.abs(gain))}</p>}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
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
