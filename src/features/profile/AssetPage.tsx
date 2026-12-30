import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, ImageIcon, RefreshCw } from 'lucide-react';
import { Button, Card, ConfirmDialog, Skeleton } from '@/shared/ui';
import { getApiMessage } from '@/shared/errors';
import { cn, formatDate, formatMoney } from '@/shared/utils';
import { assetType, payoffText } from './assets';
import AssetForm from './AssetForm';
import EstimateNote from './EstimateNote';
import { deleteAsset, findCarPhoto, getAssets, removeAssetPhoto, revalueAsset, updateAsset, type Asset, type Revalue } from './profileService';
import { UploadAssetPhoto } from './AssetPhoto';
import { useAssetPhoto } from './useAssetPhoto';

/** One of your assets at /profile/assets/:id: its numbers, an edit form, and for a home, "Re-evaluate my house". */
export default function AssetPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const [asset, setAsset] = useState<Asset | null | undefined>(undefined);
  const [revaluing, setRevaluing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [estimate, setEstimate] = useState<Revalue | null>(null);
  const [finding, setFinding] = useState(false);
  const picture = useAssetPhoto(asset);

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
      setEstimate(r);
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t get an estimate right now.'));
    } finally {
      setRevaluing(false);
    }
  };

  const useEstimate = async () => {
    if (!estimate) return;
    try {
      const a = asset;
      const saved = await updateAsset(a.id, {
        type: a.type, name: a.name, value: estimate.estimate, showOnProfile: a.showOnProfile, address: a.address,
        loanBalance: a.loanBalance, interestRate: a.interestRate, paymentsLeft: a.paymentsLeft, monthlyPayment: a.monthlyPayment,
        purchaseYear: a.purchaseYear, imageUrl: a.imageUrl, color: a.color, bedrooms: a.bedrooms, bathrooms: a.bathrooms,
        squareFeet: a.squareFeet, homeType: a.homeType, loanTermYears: a.loanTermYears, loanOriginal: a.loanOriginal, loanStart: a.loanStart,
        coinId: a.coinId, coinSymbol: a.coinSymbol, quantity: a.quantity, costBasis: a.costBasis,
        walletChain: a.walletChain, walletAddress: a.walletAddress, street: a.street, unit: a.unit, city: a.city, state: a.state, zip: a.zip,
      });
      setAsset(saved);
      setEstimate(null);
      toast.success('Using the estimate');
    } catch (err) {
      toast.error(getApiMessage(err));
    }
  };
  const findPhoto = async () => {
    setFinding(true);
    try { setAsset(await findCarPhoto(asset.id)); toast.success('Found a photo'); }
    catch (err) { toast.error(getApiMessage(err, 'Couldn’t find a photo of that car.')); }
    finally { setFinding(false); }
  };

  const facts: [string, string][] = [];
  if (asset.loanBalance != null) facts.push([asset.type === 'HOME' ? 'Mortgage left' : 'Loan left', formatMoney(asset.loanBalance)]);
  if (asset.interestRate != null) facts.push(['Interest rate', `${asset.interestRate}%`]);
  if (asset.monthlyPayment != null) facts.push(['Monthly payment', formatMoney(asset.monthlyPayment)]);
  if (asset.type === 'HOME' && asset.loanBalance == null) facts.push(['Mortgage', 'Fully paid off']);
  if (asset.paymentsLeft != null) facts.push(['Payments left', `${asset.paymentsLeft} (${payoffText(asset.paymentsLeft)})`]);
  if (asset.purchaseYear != null) facts.push([asset.type === 'HOME' ? 'Year bought' : 'Model year', String(asset.purchaseYear)]);
  if (asset.loanTermYears != null) facts.push(['Loan length', `${asset.loanTermYears} years`]);
  if (asset.color) facts.push(['Color', asset.color]);
  if (asset.walletAddress) facts.push(['Wallet', `${asset.walletAddress.slice(0, 6)}…${asset.walletAddress.slice(-4)}`]);
  for (const h of asset.holdings ?? []) facts.push([`${h.symbol} on ${h.network}`, `${h.amount} · ${formatMoney(h.usd)}`]);
  if (asset.quantity != null) facts.push(['Amount held', `${asset.quantity} ${asset.coinSymbol ?? ''}`.trim()]);
  if (asset.costBasis != null) facts.push(['You paid', formatMoney(asset.costBasis)]);
  if (asset.costBasis != null && asset.type === 'CRYPTO') facts.push(['Up or down', `${asset.value >= asset.costBasis ? '+' : '−'}${formatMoney(Math.abs(asset.value - asset.costBasis))}`]);
  if (asset.bedrooms != null || asset.squareFeet != null) facts.push(['Home', [asset.bedrooms != null && `${asset.bedrooms} bd`, asset.bathrooms != null && `${asset.bathrooms} ba`, asset.squareFeet != null && `${asset.squareFeet.toLocaleString()} sq ft`].filter(Boolean).join(' · ')]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/profile?tab=assets" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg"><ArrowLeft className="h-4 w-4" aria-hidden /> Profile</Link>
      <Card className="overflow-hidden">
        {picture && <img src={picture} alt={asset.name} referrerPolicy="no-referrer" className="aspect-[16/9] w-full object-cover" />}
        <div className="p-6">
        <div className="flex items-start gap-4">
          <span className={cn('grid h-14 w-14 shrink-0 place-items-center rounded-full', asset.debt ? 'bg-danger-soft text-danger' : 'bg-brand-soft text-brand')}><Icon className="h-6 w-6" aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-extrabold tracking-tight">{asset.name}</h1>
            <p className="text-sm text-muted">{label}{asset.address ? ` · ${asset.address}` : ''}</p>
          </div>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div><p className="text-sm text-muted">{asset.debt ? 'Owed' : 'Worth'}</p><p className="text-3xl font-extrabold tabular-nums">{formatMoney(asset.value)}</p>
            {asset.valuedAt && (asset.source === 'PLAID' || asset.type === 'CRYPTO') && <p className="text-xs text-muted">{asset.type === 'CRYPTO' ? 'At the live price, ' : 'Updated '}{formatDate(asset.valuedAt)}</p>}</div>
          {!asset.debt && asset.loanBalance != null && <div><p className="text-sm text-muted">Your equity</p><p className="text-3xl font-extrabold tabular-nums">{formatMoney(asset.equity)}</p></div>}
        </div>
        {facts.length > 0 && (
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-5 text-sm">
            {facts.map(([k, v]) => <div key={k}><dt className="text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
          </dl>
        )}
        {asset.type === 'HOME' && missingForEstimate(asset).length > 0 && (
          <p className="mt-5 text-sm text-muted">The estimate will be rougher without the {missingForEstimate(asset).join(', ')}. You can add them with Edit below.</p>
        )}
        {asset.type === 'HOME' && (
          <Button className="mt-6" onClick={revalue} loading={revaluing} disabled={!asset.address}>
            <RefreshCw className="h-4 w-4" aria-hidden /> Re-evaluate my house
          </Button>
        )}
        {(asset.type === 'HOME' || asset.type === 'VEHICLE') && (
          <div className="mt-4 flex flex-wrap gap-2">
            <UploadAssetPhoto asset={asset} onUploaded={setAsset} />
            {asset.photoUpdatedAt && (
              <Button size="sm" variant="ghost" onClick={async () => {
                try { setAsset(await removeAssetPhoto(asset.id)); toast.success('Photo removed'); }
                catch (err) { toast.error(getApiMessage(err)); }
              }}>Remove photo</Button>
            )}
            {asset.type === 'VEHICLE' && (
              <Button size="sm" variant="secondary" onClick={findPhoto} loading={finding}>
                <ImageIcon className="h-4 w-4" aria-hidden /> {asset.imageUrl ? 'Find another photo' : 'Find a photo'}
              </Button>
            )}
          </div>
        )}
        {estimate && (
          <div className="mt-5 rounded-lg border border-brand/30 bg-brand-soft/40 p-4">
            <p className="text-sm text-muted">RentCast estimate{estimate.matchedAddress ? ` for ${estimate.matchedAddress}` : ''}</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums">{formatMoney(estimate.estimate)}</p>
            {estimate.low != null && estimate.high != null && <p className="text-sm text-muted">Likely between {formatMoney(estimate.low)} and {formatMoney(estimate.high)}</p>}
            <p className="mt-2 text-sm text-muted">Far from what you expected? Check the address and home type, add bedrooms, bathrooms and square feet below, then try again. You can always keep your own number.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" onClick={useEstimate}>Use this estimate</Button>
              <Button size="sm" variant="secondary" onClick={() => setEstimate(null)}>Keep {formatMoney(asset.value)}</Button>
            </div>
          </div>
        )}
        {asset.type === 'HOME' && !asset.address && <p className="mt-2 text-sm text-muted">Add the address below to get an estimate.</p>}
        {asset.type === 'HOME' && <EstimateNote className="mt-4" text="A home’s value is an automated estimate from public records and nearby sales, not an appraisal. The real price can be higher or lower." />}
        </div>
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
          try { await deleteAsset(asset.id); toast.success('Deleted'); navigate('/profile?tab=assets'); }
          catch (err) { toast.error(getApiMessage(err)); setDeleting(false); }
        }} />
    </div>
  );
}

/** The home details the estimate uses that aren't filled in yet, in plain words. */
function missingForEstimate(a: Asset): string[] {
  return [
    !a.homeType && 'home type',
    a.bedrooms == null && 'bedrooms',
    a.bathrooms == null && 'bathrooms',
    a.squareFeet == null && 'square feet',
  ].filter((x): x is string => Boolean(x));
}
