import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button, DateInput, Input, Select } from '@/shared/ui';
import { Loading } from '@/shared/PageLoader';
import { getApiMessage, getFieldErrors } from '@/shared/errors';
import { cn, formatMoney } from '@/shared/utils';
import { ASSET_TYPES, WALLET_CHAINS, assetType, canHaveLoan, isDebtType, payoffText, splitAddress } from './assets';
import { loanToday } from './loan';
import { UploadAssetPhoto } from './AssetPhoto';
import { HOME_TYPES, createAsset, searchCoins, updateAsset, type Asset, type AssetInput, type AssetType, type Coin, type HomeType, type WalletChain } from './profileService';

const num = (s: string) => (s.trim() === '' ? null : Number(s));
const str = (n: number | string | undefined | null) => (n == null ? '' : String(n));

/**
 * Add or edit one asset or debt. For a loan, people give what's on their loan papers (amount borrowed, rate, term,
 * start month) and the form works out the monthly payment, payments left and balance. They can type their
 * statement's numbers over those.
 */
export default function AssetForm({ asset, onSaved }: { asset?: Asset; onSaved: (a: Asset) => void }) {
  const [type, setType] = useState<AssetType>(asset?.type ?? 'CASH');
  const [f, setF] = useState({
    name: asset?.name ?? '', value: str(asset?.value), address: asset?.address ?? '', imageUrl: asset?.imageUrl ?? '',
    color: asset?.color ?? '', year: str(asset?.purchaseYear), beds: str(asset?.bedrooms), baths: str(asset?.bathrooms),
    sqft: str(asset?.squareFeet), homeType: asset?.homeType ?? '', original: str(asset?.loanOriginal), rate: str(asset?.interestRate),
    term: str(asset?.loanTermYears), start: asset?.loanStart?.slice(0, 7) ?? '',
    balance: str(asset?.loanBalance), monthly: str(asset?.monthlyPayment), payments: str(asset?.paymentsLeft),
    qty: str(asset?.quantity), cost: str(asset?.costBasis), wallet: asset?.walletAddress ?? '',
    ...(asset?.street ? { street: asset.street, city: asset.city ?? '', state: asset.state ?? '', zip: asset.zip ?? '' } : splitAddress(asset?.address)),
    unit: asset?.unit ?? '',
  });
  const [byWallet, setByWallet] = useState(Boolean(asset?.walletAddress));
  const [chain, setChain] = useState<WalletChain>(asset?.walletChain ?? 'EVM');
  const chainInfo = WALLET_CHAINS.find((c) => c.chain === chain)!;
  const [coin, setCoin] = useState<Pick<Coin, 'id' | 'symbol' | 'name'> | null>(asset?.coinId ? { id: asset.coinId, symbol: asset.coinSymbol ?? '', name: asset.name } : null);
  const [coinQuery, setCoinQuery] = useState('');
  const [coins, setCoins] = useState<Coin[]>([]);
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    setSearching(coinQuery.trim().length >= 2);
    if (coinQuery.trim().length < 2) { setCoins([]); return; }
    const c = new AbortController();
    const t = setTimeout(() => searchCoins(coinQuery.trim(), c.signal).then(setCoins).catch(() => setCoins([])).finally(() => { if (!c.signal.aborted) setSearching(false); }), 300);
    return () => { clearTimeout(t); c.abort(); };
  }, [coinQuery]);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
  const [paidOff, setPaidOff] = useState(asset ? asset.type === 'HOME' && asset.loanBalance == null : false);
  // Once someone types their statement's numbers, keep them instead of the worked-out ones.
  const [ownNumbers, setOwnNumbers] = useState(Boolean(asset?.loanBalance != null && asset?.loanOriginal == null));
  const [shown, setShown] = useState(asset?.showOnProfile ?? false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const debt = isDebtType(type);
  const crypto = type === 'CRYPTO';
  const home = type === 'HOME';
  const car = type === 'VEHICLE';
  const hasLoan = canHaveLoan(type) && !(home && paidOff);
  const worked = useMemo(() => (f.original && f.rate !== '' && f.term && f.start
    ? loanToday({ original: Number(f.original), ratePercent: Number(f.rate), termYears: Number(f.term), start: f.start }) : null),
  [f.original, f.rate, f.term, f.start]);
  const balance = ownNumbers || !worked ? num(f.balance) : worked.balance;
  const monthly = ownNumbers || !worked ? num(f.monthly) : worked.monthlyPayment;
  const payments = ownNumbers || !worked ? num(f.payments) : worked.paymentsLeft;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const loanish = hasLoan || debt;
    const body: AssetInput = {
      type, name: f.name, value: Number(f.value), showOnProfile: shown,
      address: null, street: home ? f.street : null, unit: home ? f.unit : null, city: home ? f.city : null,
      state: home ? f.state : null, zip: home ? f.zip : null, imageUrl: home || car ? f.imageUrl : null, color: car ? f.color : null,
      purchaseYear: num(f.year), bedrooms: home ? num(f.beds) : null, bathrooms: home ? num(f.baths) : null,
      squareFeet: home ? num(f.sqft) : null, homeType: home && f.homeType ? (f.homeType as HomeType) : null,
      loanOriginal: loanish ? num(f.original) : null, interestRate: loanish ? num(f.rate) : null,
      loanTermYears: loanish ? num(f.term) : null, loanStart: loanish && f.start ? `${f.start}-01` : null,
      loanBalance: hasLoan ? balance : null, monthlyPayment: loanish ? monthly : null, paymentsLeft: loanish ? payments : null,
    };
    if (debt) body.value = Number(ownNumbers || !worked ? f.value : worked.balance);
    if (crypto && byWallet) {
      if (!f.wallet.trim()) { setErrors({ walletAddress: 'Paste the wallet address' }); return; }
      Object.assign(body, { name: f.name.trim() || `${chainInfo.label.split(' ')[0]} wallet`, value: asset?.value ?? 0, walletChain: chain, walletAddress: f.wallet.trim(), costBasis: num(f.cost) });
    } else if (crypto) {
      if (!coin) { setErrors({ coinId: 'Pick a coin from the list' }); return; }
      Object.assign(body, { name: f.name.trim() || coin.name, value: asset?.value ?? 0, coinId: coin.id, coinSymbol: coin.symbol, quantity: num(f.qty), costBasis: num(f.cost) });
    }
    setSaving(true);
    try {
      const saved = asset ? await updateAsset(asset.id, body) : await createAsset(body);
      toast.success(asset ? 'Saved' : `${saved.name} added`);
      onSaved(saved);
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getApiMessage(err, 'Couldn’t save that. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <Select label="Type" value={type} onChange={(v) => setType(v as AssetType)} error={errors.type}
        options={ASSET_TYPES.map((t) => ({ value: t.type, label: t.label }))} />
      {crypto && (
        <div role="radiogroup" aria-label="How to add it" className="grid grid-cols-2 gap-1 rounded-lg bg-surface-2 p-1">
          {[['Type the amount', false], ['Wallet address', true]].map(([label, on]) => (
            <button key={String(label)} type="button" role="radio" aria-checked={byWallet === on} onClick={() => setByWallet(on as boolean)}
              className={`rounded-md px-3 py-2 text-sm font-semibold cursor-pointer ${byWallet === on ? 'bg-surface shadow-sm' : 'text-muted'}`}>{label}</button>
          ))}
        </div>
      )}
      {crypto && byWallet && (
        <>
          <Select label="Network" value={chain} onChange={(v) => setChain(v as WalletChain)} error={errors.walletChain}
            options={WALLET_CHAINS.map((c) => ({ value: c.chain, label: c.label }))} />
          <Input label="Public wallet address" placeholder={chainInfo.placeholder} value={f.wallet} onChange={set('wallet')} error={errors.walletAddress}
            autoComplete="off" spellCheck={false} hint={`Reads ${chainInfo.covers}. Only the public address, never a private key or seed phrase. Only you can see it.`} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Name" placeholder={`${chainInfo.label.split(' ')[0]} wallet`} value={f.name} onChange={set('name')} error={errors.name} />
            <Input label="What you paid in all (optional)" inputMode="decimal" placeholder="1200" value={f.cost} onChange={set('cost')} error={errors.costBasis} />
          </div>
        </>
      )}
      {crypto && !byWallet && (
        <div>
          {coin ? (
            <div className="flex items-center justify-between rounded-lg border border-line px-3 py-2.5">
              <span className="font-semibold">{coin.name} <span className="text-muted">{coin.symbol}</span></span>
              <button type="button" onClick={() => setCoin(null)} className="text-sm font-semibold text-brand cursor-pointer">Change</button>
            </div>
          ) : (
            <>
              <Input label="Coin" placeholder="Search, like ETH or Solana" value={coinQuery} onChange={(e) => setCoinQuery(e.target.value)} error={errors.coinId} />
              {searching && coins.length === 0 && <Loading label="Looking for coins" />}
              {coins.length > 0 && (
                <ul className="mt-1 max-h-56 overflow-y-auto rounded-lg border border-line">
                  {coins.map((c) => (
                    <li key={c.id}>
                      <button type="button" onClick={() => { setCoin(c); setCoinQuery(''); if (!f.name) setF((x) => ({ ...x, name: c.name })); }}
                        className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-surface-2 cursor-pointer">
                        {c.thumb && <img src={c.thumb} alt="" className="h-5 w-5 rounded-full" />}
                        <span className="font-medium">{c.name}</span><span className="text-muted">{c.symbol}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}
      {crypto && !byWallet && (
        <div className="grid grid-cols-2 gap-3">
          <Input label="Amount you hold" inputMode="decimal" placeholder="0.5" value={f.qty} onChange={set('qty')} error={errors.quantity} />
          <Input label="What you paid in all (optional)" inputMode="decimal" placeholder="1200" value={f.cost} onChange={set('cost')} error={errors.costBasis} />
        </div>
      )}
      {!crypto && <Input label={car ? 'Make and model' : 'Name'} placeholder={assetType(type).example} value={f.name} onChange={set('name')} error={errors.name} />}
      {!crypto && !(debt && worked && !ownNumbers) && (
        <Input label={debt ? 'Balance owed today' : home ? 'What you think it’s worth' : 'What it’s worth'} inputMode="decimal"
          value={f.value} onChange={set('value')} error={errors.value} hint={home ? 'Your own number. Re-evaluate shows an estimate you can choose to use.' : undefined} />
      )}

      {home && (
        <>
          <div className="grid grid-cols-[1fr_6rem] gap-3">
            <Input label="Street address" placeholder="123 Main St" value={f.street} onChange={set('street')} error={errors.street} autoComplete="address-line1" />
            <Input label="Unit (optional)" placeholder="Apt 4" value={f.unit} onChange={set('unit')} error={errors.unit} autoComplete="address-line2" />
          </div>
          <div className="grid grid-cols-[1fr_4.5rem_6.5rem] gap-3">
            <Input label="City" placeholder="Houston" value={f.city} onChange={set('city')} error={errors.city} autoComplete="address-level2" />
            <Input label="State" placeholder="TX" maxLength={2} value={f.state} onChange={set('state')} error={errors.state} autoComplete="address-level1" />
            <Input label="Zip code" inputMode="numeric" placeholder="77002" maxLength={10} value={f.zip} onChange={set('zip')} error={errors.zip} autoComplete="postal-code" />
          </div>
          <p className="-mt-2 text-xs text-muted">Used only for the value estimate. Nobody else ever sees it.</p>
          <Select label="Home type" value={f.homeType} onChange={(homeType) => setF((x) => ({ ...x, homeType }))} error={errors.homeType}
            options={[{ value: '', label: 'Not sure' }, ...HOME_TYPES]} />
          <div className="grid grid-cols-3 gap-3">
            <Input label="Bedrooms" inputMode="numeric" value={f.beds} onChange={set('beds')} error={errors.bedrooms} />
            <Input label="Bathrooms" inputMode="decimal" value={f.baths} onChange={set('baths')} error={errors.bathrooms} />
            <Input label="Square feet" inputMode="numeric" value={f.sqft} onChange={set('sqft')} error={errors.squareFeet} />
          </div>
        </>
      )}
      {car && <Input label="Color" placeholder="Gray" value={f.color} onChange={set('color')} error={errors.color} />}
      {(home || car) && (
        <Input label={home ? 'Year you bought it' : 'Model year'} inputMode="numeric" placeholder={home ? '2022' : '2021'} value={f.year} onChange={set('year')} error={errors.purchaseYear} />
      )}
      {(home || car) && (
        <Input label="Photo link (optional)" placeholder="https://…" value={f.imageUrl} onChange={set('imageUrl')} error={errors.imageUrl}
          hint={asset ? 'Or upload one from your phone or computer below.' : 'You can upload your own photo once it’s saved.'} />
      )}
      {(home || car) && asset && <UploadAssetPhoto asset={asset} onUploaded={onSaved} />}

      {home && (
        <div role="radiogroup" aria-label="Mortgage" className="grid grid-cols-2 gap-1 rounded-lg bg-surface-2 p-1">
          {[{ v: false, l: 'On a mortgage' }, { v: true, l: 'Fully paid off' }].map(({ v, l }) => (
            <button key={l} type="button" role="radio" aria-checked={paidOff === v} onClick={() => setPaidOff(v)}
              className={cn('h-10 rounded-md text-sm font-semibold cursor-pointer', paidOff === v ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg')}>{l}</button>
          ))}
        </div>
      )}

      {(hasLoan || debt) && (
        <fieldset className="space-y-4 rounded-lg border border-line p-4">
          <legend className="px-1 text-sm font-semibold">{home ? 'Mortgage' : debt ? 'Loan or card details' : 'Car loan'}</legend>
          <p className="text-sm text-muted">From your loan papers. We work out the rest.</p>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Amount borrowed" inputMode="decimal" placeholder="300000" value={f.original} onChange={set('original')} error={errors.loanOriginal} />
            <Input label="Interest rate (%)" inputMode="decimal" placeholder="6.5" value={f.rate} onChange={set('rate')} error={errors.interestRate} />
            <Input label="Loan length (years)" inputMode="numeric" placeholder={home ? '30' : '5'} value={f.term} onChange={set('term')} error={errors.loanTermYears} />
            <DateInput label="First payment month" mode="month" placeholder="Pick a month" value={f.start} onChange={(start) => setF((x) => ({ ...x, start }))} error={errors.loanStart} />
          </div>
          {worked && !ownNumbers && (
            <dl className="grid grid-cols-3 gap-2 rounded-md bg-surface-2 p-3 text-sm">
              <div><dt className="text-muted">Monthly payment</dt><dd className="font-bold tabular-nums">{formatMoney(worked.monthlyPayment)}</dd></div>
              <div><dt className="text-muted">Payments left</dt><dd className="font-bold tabular-nums">{worked.paymentsLeft}</dd><dd className="text-xs text-muted">{payoffText(worked.paymentsLeft)}</dd></div>
              <div><dt className="text-muted">Still owed</dt><dd className="font-bold tabular-nums">{formatMoney(worked.balance)}</dd></div>
            </dl>
          )}
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" checked={ownNumbers || !worked} disabled={!worked} onChange={(e) => setOwnNumbers(e.target.checked)} className="h-4 w-4 accent-[var(--color-brand)]" />
            Use the numbers from my latest statement instead
          </label>
          {(ownNumbers || !worked) && (
            <div className="grid grid-cols-3 gap-3">
              {!debt && <Input label="Still owed" inputMode="decimal" value={f.balance} onChange={set('balance')} error={errors.loanBalance} />}
              <Input label="Monthly payment" inputMode="decimal" value={f.monthly} onChange={set('monthly')} error={errors.monthlyPayment} />
              <Input label="Payments left" inputMode="numeric" value={f.payments} onChange={set('payments')} error={errors.paymentsLeft} />
            </div>
          )}
        </fieldset>
      )}

      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" checked={shown} onChange={(e) => setShown(e.target.checked)} className="h-4 w-4 accent-[var(--color-brand)]" />
        Show on my profile to people I follow back
      </label>
      <Button type="submit" loading={saving} className="w-full">{asset ? 'Save changes' : 'Add'}</Button>
    </form>
  );
}
