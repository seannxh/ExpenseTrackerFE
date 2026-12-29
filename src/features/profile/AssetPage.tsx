import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { Button, Card, ConfirmDialog, Skeleton } from '@/shared/ui';
import { getApiMessage } from '@/shared/errors';
import { cn, formatDate, formatMoney } from '@/shared/utils';
import { assetType, payoffText } from './assets';
import AssetForm from './AssetForm';
import EstimateNote from './EstimateNote';
import { deleteAsset, getAssets, revalueAsset, type Asset } from './profileService';

/** One of your assets at /profile/assets/:id: its numbers, an edit form, and for a home, "Re-evaluate my house". */
export default function AssetPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const [asset, setAsset] = useState<Asset | null | undefined>(undefined);
  const [revaluing, setRevaluing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [range, setRange] = useState<string | null>(null);

  useEffect(() => {
    const c = new AbortController();
    getAssets(c.signal).then((w) => setAsset(w.assets.find((a) => a.id === id) ?? null)).catch(() => setAsset(null));
    return () => c.abort();
  }, [id]);

  if (asset === undefined) return <div className="mx-auto max-w-3xl"><Skeleton className="h-64" /></div>;
  if (asset === null) return <Card className="mx-auto max-w-3xl p-6 text-sm text-muted">We couldn’t find that asset. <Link to="/profile" className="font-semibold text-brand">Back to your profile</Link></Card>;

  const { icon: Icon, label } = assetType(asset.type);
  const revalue = async () => {
    setRevaluing(true);
    try {
      const r = await revalueAsset(asset.id);
      setAsset(r.asset);
      setRange(r.low != null && r.high != null ? `${formatMoney(r.low)} to ${formatMoney(r.high)}` : null);
      const change = r.asset.value - r.previousValue;
      toast.success(`New estimate ${formatMoney(r.asset.value)} (${change >= 0 ? 'up' : 'down'} ${formatMoney(Math.abs(change))})`);
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t get an estimate right now.'));
    } finally {
      setRevaluing(false);
    }
  };

  const facts: [string, string][] = [];
  if (asset.loanBalance != null) facts.push([asset.type === 'HOME' ? 'Mortgage left' : 'Loan left', formatMoney(asset.loanBalance)]);
  if (asset.interestRate != null) facts.push(['Interest rate', `${asset.interestRate}%`]);
  if (asset.monthlyPayment != null) facts.push(['Monthly payment', formatMoney(asset.monthlyPayment)]);
  if (asset.type === 'HOME' && asset.loanBalance == null) facts.push(['Mortgage', 'Fully paid off']);
  if (asset.paymentsLeft != null) facts.push(['Payments left', `${asset.paymentsLeft} (${payoffText(asset.paymentsLeft)})`]);
  if (asset.purchaseYear != null) facts.push([asset.type === 'HOME' ? 'Year bought' : 'Year', String(asset.purchaseYear)]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/net-worth" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg"><ArrowLeft className="h-4 w-4" aria-hidden /> Net worth</Link>
      <Card className="p-6">
        <div className="flex items-start gap-4">
          <span className={cn('grid h-14 w-14 shrink-0 place-items-center rounded-full', asset.debt ? 'bg-danger-soft text-danger' : 'bg-brand-soft text-brand')}><Icon className="h-6 w-6" aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-extrabold tracking-tight">{asset.name}</h1>
            <p className="text-sm text-muted">{label}{asset.address ? ` · ${asset.address}` : ''}</p>
          </div>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div><p className="text-sm text-muted">{asset.debt ? 'Owed' : 'Worth'}</p><p className="text-3xl font-extrabold tabular-nums">{formatMoney(asset.value)}</p>
            {asset.valuedAt && <p className="text-xs text-muted">{asset.source === 'PLAID' ? 'Updated' : 'Estimated'} {formatDate(asset.valuedAt)}{range ? `, range ${range}` : ''}</p>}</div>
          {!asset.debt && asset.loanBalance != null && <div><p className="text-sm text-muted">Your equity</p><p className="text-3xl font-extrabold tabular-nums">{formatMoney(asset.equity)}</p></div>}
        </div>
        {facts.length > 0 && (
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-5 text-sm">
            {facts.map(([k, v]) => <div key={k}><dt className="text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
          </dl>
        )}
        {asset.type === 'HOME' && (
          <Button className="mt-6" onClick={revalue} loading={revaluing} disabled={!asset.address}>
            <RefreshCw className="h-4 w-4" aria-hidden /> Re-evaluate my house
          </Button>
        )}
        {asset.type === 'HOME' && !asset.address && <p className="mt-2 text-sm text-muted">Add the address below to get an estimate.</p>}
        {asset.type === 'HOME' && <EstimateNote className="mt-4" text="A home’s value is an automated estimate from public records and nearby sales, not an appraisal. The real price can be higher or lower." />}
      </Card>

      <Card className="p-6">
        <h2 className="mb-4 text-base font-semibold">Edit</h2>
        <AssetForm key={`${asset.id}-${asset.value}`} asset={asset} onSaved={setAsset} />
      </Card>
      <Button variant="ghost" className="text-danger" onClick={() => setConfirming(true)}>Delete {asset.name}</Button>
      <ConfirmDialog open={confirming} title={`Delete ${asset.name}?`} message="It comes off your net worth. This can’t be undone." loading={deleting}
        onCancel={() => setConfirming(false)}
        onConfirm={async () => {
          setDeleting(true);
          try { await deleteAsset(asset.id); toast.success('Deleted'); navigate('/net-worth'); }
          catch (err) { toast.error(getApiMessage(err)); setDeleting(false); }
        }} />
    </div>
  );
}
