import { Link } from 'react-router-dom';
import { Landmark, Plus, RefreshCw } from 'lucide-react';
import { Button, Card } from '@/shared/ui';
import { Loading } from '@/shared/PageLoader';
import { formatMoney } from '@/shared/utils';
import AssetBubble from './AssetBubble';
import EstimateNote from './EstimateNote';
import NetWorthChart from './NetWorthChart';
import { lastUpdated, whenUpdated } from './linked';
import type { Asset } from './profileService';
import type { MyNetWorth } from './useNetWorth';

/** The part of a profile only its owner gets: the total, how it moved, linked accounts and crypto. */
export default function NetWorthSection({ mine, onAdd }: { mine: MyNetWorth; onAdd: () => void }) {
  const { worth, savedAt, failed } = mine;
  const crypto = worth?.assets.filter((a) => a.type === 'CRYPTO') ?? [];
  if (!worth && !failed) return <Loading label="Loading your net worth" className="mt-6 h-64" />;
  return (
    <div className="mt-6 space-y-6">
      {worth && (
        <Card className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm text-muted">Estimated net worth</h2>
              <p className="mt-1 text-4xl font-extrabold tabular-nums sm:text-5xl">{formatMoney(worth.netWorth)}</p>
            </div>
            <Button size="sm" onClick={onAdd}><Plus className="h-4 w-4" aria-hidden /> Add</Button>
          </div>
          {savedAt && <p role="status" className="mt-1 text-xs text-muted">Showing numbers from {whenUpdated(savedAt)} while the latest load.</p>}
          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4 text-sm">
            <div><p className="text-muted">Assets</p><p className="text-lg font-bold tabular-nums">{formatMoney(worth.owned)}</p></div>
            <div><p className="text-muted">Loans &amp; cards</p><p className="text-lg font-bold tabular-nums text-danger">{formatMoney(worth.owed)}</p></div>
          </div>
          <NetWorthChart className="mt-5 border-t border-line pt-5" refreshKey={savedAt ? null : worth.netWorth} />
          <EstimateNote className="mt-5" text="These figures are estimates, not exact values. Home values are automated estimates, linked balances can lag by a day, and anything you type in is only as current as your last edit." />
        </Card>
      )}
      <LinkedAccounts mine={mine} />
      {crypto.length > 0 && <CryptoCard items={crypto} />}
    </div>
  );
}

/** Hidden until the server has Plaid set up. */
function LinkedAccounts({ mine: { bank, updating, busy, sync, link } }: { mine: MyNetWorth }) {
  if (!bank.enabled) return null;
  const linked = bank.connections.length > 0;
  const updated = lastUpdated(bank.connections);
  return (
    <Card className="p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-brand-soft text-brand"><Landmark className="h-5 w-5" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{linked ? 'Linked accounts' : 'Link a 401k, Roth IRA or brokerage'}</h2>
          <p className="text-pretty text-sm text-muted">
            {linked ? 'Balances update when you open Ledgerly or your profile. Banks send new ones about once a day. Press Sync to bring in a newly connected bank or card.'
              : 'Sign in through Plaid and its balance comes in here. Banks and cards you connect in Settings count too.'}
          </p>
          {linked && <p role="status" className="mt-1 text-sm font-semibold">{updating || busy === 'sync' ? 'Updating…' : updated ? `Last updated ${whenUpdated(updated)}` : 'Not updated yet'}</p>}
        </div>
        <div className="flex gap-2">
          {linked && <Button variant="secondary" loading={busy === 'sync'} disabled={busy !== null} onClick={() => sync()}><RefreshCw className="h-4 w-4" aria-hidden /> Sync</Button>}
          <Button loading={busy === 'link'} disabled={busy !== null} onClick={() => link()}>Link</Button>
        </div>
      </div>
      {bank.connections.filter((c) => c.needsLogin).map((c) => (
        <div key={c.id} className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="min-w-0 flex-1 basis-56 text-pretty text-sm"><span className="font-semibold text-danger">{c.name} needs you to sign in again.</span> Its last balance stays here until you do.</p>
          <Button size="sm" disabled={busy !== null} onClick={() => link(c)}>Sign in</Button>
        </div>
      ))}
    </Card>
  );
}

/** Each coin you hold, what it's worth at today's price, and how far up or down it is from what you paid. */
function CryptoCard({ items }: { items: Asset[] }) {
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

/** What you own, then what you owe, for the Assets tab on your own profile. */
export function AssetGroups({ items }: { items: Asset[] }) {
  return (
    <div className="space-y-6">
      <Group title="Assets" empty="Add your savings, retirement, car or home." items={items.filter((a) => !a.debt)} />
      <Group title="Loans & cards" empty="No loans or cards added yet." items={items.filter((a) => a.debt)} />
    </div>
  );
}

function Group({ title, empty, items }: { title: string; empty: string; items: Asset[] }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      {items.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{items.map((a) => <AssetBubble key={a.id} asset={a} clickable />)}</div>
      ) : <p className="text-sm text-muted">{empty}</p>}
    </section>
  );
}
