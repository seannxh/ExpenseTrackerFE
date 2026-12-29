import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button, Input, Select } from '@/shared/ui';
import { getApiMessage, getFieldErrors } from '@/shared/errors';
import { ASSET_TYPES, assetType, canHaveLoan, isDebtType } from './assets';
import { createAsset, updateAsset, type Asset, type AssetInput, type AssetType } from './profileService';

const num = (s: string) => (s.trim() === '' ? null : Number(s));
const str = (n: number | undefined | null) => (n == null ? '' : String(n));

/** Add or edit one asset or debt. A home also takes its address and mortgage; a car takes its loan. */
export default function AssetForm({ asset, onSaved }: { asset?: Asset; onSaved: (a: Asset) => void }) {
  const [type, setType] = useState<AssetType>(asset?.type ?? 'CASH');
  const [name, setName] = useState(asset?.name ?? '');
  const [value, setValue] = useState(str(asset?.value));
  const [address, setAddress] = useState(asset?.address ?? '');
  const [loan, setLoan] = useState(str(asset?.loanBalance));
  const [rate, setRate] = useState(str(asset?.interestRate));
  const [payments, setPayments] = useState(str(asset?.paymentsLeft));
  const [monthly, setMonthly] = useState(str(asset?.monthlyPayment));
  // A home is either paid off or still has a mortgage. Paid off hides and clears the mortgage fields.
  const [paidOff, setPaidOff] = useState(asset ? asset.type === 'HOME' && asset.loanBalance == null : false);
  const [year, setYear] = useState(str(asset?.purchaseYear));
  const [shown, setShown] = useState(asset?.showOnProfile ?? false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const debt = isDebtType(type);
  const hasLoan = canHaveLoan(type) && !(type === 'HOME' && paidOff);
  const loanFields = hasLoan || debt;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const body: AssetInput = {
      type, name, value: Number(value), showOnProfile: shown, address: type === 'HOME' ? address : null,
      loanBalance: hasLoan ? num(loan) : null, interestRate: loanFields ? num(rate) : null,
      paymentsLeft: loanFields ? num(payments) : null, monthlyPayment: loanFields ? num(monthly) : null, purchaseYear: num(year),
    };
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
      <Input label="Name" placeholder={assetType(type).example} value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
      <Input label={debt ? 'Amount owed' : 'What it’s worth'} inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} error={errors.value} />
      {type === 'HOME' && (
        <Input label="Address" placeholder="123 Main St, Houston, TX 77002" value={address} onChange={(e) => setAddress(e.target.value)}
          error={errors.address} hint="Used only to estimate the value. Nobody else ever sees it." />
      )}
      {type === 'HOME' && (
        <div role="radiogroup" aria-label="Mortgage" className="grid grid-cols-2 gap-1 rounded-lg bg-surface-2 p-1">
          {[{ v: false, l: 'On a mortgage' }, { v: true, l: 'Fully paid off' }].map(({ v, l }) => (
            <button key={l} type="button" role="radio" aria-checked={paidOff === v} onClick={() => setPaidOff(v)}
              className={`h-10 rounded-md text-sm font-semibold cursor-pointer ${paidOff === v ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg'}`}>{l}</button>
          ))}
        </div>
      )}
      {hasLoan && (
        <Input label={type === 'HOME' ? 'Mortgage left' : 'Loan left'} inputMode="decimal" value={loan} onChange={(e) => setLoan(e.target.value)} error={errors.loanBalance} />
      )}
      {loanFields && (
        <div className="grid grid-cols-2 gap-4">
          <Input label="Interest rate (%)" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} error={errors.interestRate} />
          <Input label="Payments left" inputMode="numeric" value={payments} onChange={(e) => setPayments(e.target.value)} error={errors.paymentsLeft} />
          <Input label="Monthly payment" inputMode="decimal" value={monthly} onChange={(e) => setMonthly(e.target.value)} error={errors.monthlyPayment} />
        </div>
      )}
      <Input label={type === 'HOME' ? 'Year bought' : 'Year'} inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} error={errors.purchaseYear} />
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" checked={shown} onChange={(e) => setShown(e.target.checked)} className="h-4 w-4 accent-[var(--color-brand)]" />
        Show on my profile to people I follow back
      </label>
      <Button type="submit" loading={saving} className="w-full">{asset ? 'Save changes' : 'Add'}</Button>
    </form>
  );
}
