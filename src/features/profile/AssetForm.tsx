import { useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button, Input, Select } from '@/shared/ui';
import { getApiMessage, getFieldErrors } from '@/shared/errors';
import { cn, formatMoney } from '@/shared/utils';
import { ASSET_TYPES, assetType, canHaveLoan, isDebtType, payoffText } from './assets';
import { loanToday } from './loan';
import { createAsset, updateAsset, type Asset, type AssetInput, type AssetType } from './profileService';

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
    sqft: str(asset?.squareFeet), original: str(asset?.loanOriginal), rate: str(asset?.interestRate),
    term: str(asset?.loanTermYears), start: asset?.loanStart?.slice(0, 7) ?? '',
    balance: str(asset?.loanBalance), monthly: str(asset?.monthlyPayment), payments: str(asset?.paymentsLeft),
  });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
  const [paidOff, setPaidOff] = useState(asset ? asset.type === 'HOME' && asset.loanBalance == null : false);
  // Once someone types their statement's numbers, keep them instead of the worked-out ones.
  const [ownNumbers, setOwnNumbers] = useState(Boolean(asset?.loanBalance != null && asset?.loanOriginal == null));
  const [shown, setShown] = useState(asset?.showOnProfile ?? false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const debt = isDebtType(type);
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
      address: home ? f.address : null, imageUrl: home || car ? f.imageUrl : null, color: car ? f.color : null,
      purchaseYear: num(f.year), bedrooms: home ? num(f.beds) : null, bathrooms: home ? num(f.baths) : null,
      squareFeet: home ? num(f.sqft) : null,
      loanOriginal: loanish ? num(f.original) : null, interestRate: loanish ? num(f.rate) : null,
      loanTermYears: loanish ? num(f.term) : null, loanStart: loanish && f.start ? `${f.start}-01` : null,
      loanBalance: hasLoan ? balance : null, monthlyPayment: loanish ? monthly : null, paymentsLeft: loanish ? payments : null,
    };
    if (debt) body.value = Number(ownNumbers || !worked ? f.value : worked.balance);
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
      <Select label="Type" value={type} onChange={(e) => setType(e.target.value as AssetType)} error={errors.type}>
        {ASSET_TYPES.map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}
      </Select>
      <Input label={car ? 'Make and model' : 'Name'} placeholder={assetType(type).example} value={f.name} onChange={set('name')} error={errors.name} />
      {!(debt && worked && !ownNumbers) && (
        <Input label={debt ? 'Balance owed today' : home ? 'What you think it’s worth' : 'What it’s worth'} inputMode="decimal"
          value={f.value} onChange={set('value')} error={errors.value} hint={home ? 'Your own number. Re-evaluate shows an estimate you can choose to use.' : undefined} />
      )}

      {home && (
        <>
          <Input label="Address" placeholder="123 Main St, Houston, TX 77002" value={f.address} onChange={set('address')}
            error={errors.address} hint="Used only for the value estimate. Nobody else ever sees it." />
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
          hint={car ? 'Leave it empty and tap Find a photo on the car’s page.' : undefined} />
      )}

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
            <Input label="First payment month" type="month" value={f.start} onChange={set('start')} error={errors.loanStart} />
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
