import { useEffect, useState, type FormEvent } from 'react';
import { DollarSign } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Input, Select, Sheet } from '@/shared/ui';
import { createMoneyIn, KINDS, updateMoneyIn, type MoneyIn } from '@/features/money-in/moneyInService';
import { createExpense, updateExpense, type Expense } from './expenseService';
import { CATEGORIES, cn, toISODate } from '@/shared/utils';

type Kind = 'spent' | 'refund' | 'in';
const TYPES: { id: Kind; label: string }[] = [{ id: 'spent', label: 'Spent' }, { id: 'refund', label: 'Refund' }, { id: 'in', label: 'Money in' }];

type Props = { open: boolean; editing: Expense | null; editingIn?: MoneyIn; initialType?: 'spent' | 'in'; note?: string; onClose: () => void; onSaved: () => void };

const today = () => toISODate(new Date());

/** Slide-over form for adding and editing expenses, refunds and money received. */
export default function ExpenseSheet({ open, editing, editingIn, initialType, note, onClose, onSaved }: Props) {
  const [type, setType] = useState<Kind>('spent');
  const [kind, setKind] = useState(KINDS[0]);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [date, setDate] = useState(today());
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  // reset form each time the sheet opens
  useEffect(() => {
    if (!open) return;
    setSubmitted(false);
    setSaving(false);
    const from = editing ?? editingIn;
    setType(editing && editing.amount < 0 ? 'refund' : initialType ?? 'spent');
    setKind(editingIn?.kind ?? KINDS[0]);
    setTitle(from?.title ?? '');
    setAmount(from ? String(Math.abs(from.amount)) : '');
    setCategory(editing?.category ?? 'Food');
    setDate(from ? from.date.slice(0, 10) : today());
  }, [open, editing, editingIn, initialType]);

  const saved = editing?.id !== undefined || !!editingIn; // changing something that already exists
  const types = editingIn ? [] : editing ? TYPES.filter((t) => t.id !== 'in') : TYPES;
  const noun = type === 'in' ? 'money in' : type === 'refund' ? 'refund' : 'expense';

  const n = Number(amount);
  const errors = {
    title: !title.trim() ? type === 'in' ? 'Say where it came from' : 'Give this a name' : '',
    amount: !amount || !Number.isFinite(n) || n <= 0 ? 'Enter an amount greater than 0' : '',
    date: !date ? 'Pick a date' : '',
  };
  const show = (k: keyof typeof errors) => (submitted ? errors[k] : '');

  const options = CATEGORIES.includes(category) ? CATEGORIES : [...CATEGORIES, category];

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;
    setSaving(true);
    const value = Math.round(n * 100) / 100;
    const payload = { title: title.trim(), amount: type === 'refund' ? -value : value, category, date };
    try {
      if (type === 'in') {
        const received = { title: title.trim(), amount: value, kind, date };
        if (editingIn) await updateMoneyIn(editingIn.id, received);
        else await createMoneyIn(received);
      } else if (editing?.id !== undefined) await updateExpense(editing.id, payload);
      else await createExpense(payload);
      toast.success(`${noun[0].toUpperCase()}${noun.slice(1)} ${saved ? 'updated' : 'added'}`);
      onSaved();
    } catch (err: any) {
      console.error('Save expense failed:', err);
      toast.error(err?.response?.data?.message || err?.response?.data?.error || 'Couldn’t save that. Please try again.');
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`${saved ? 'Edit' : 'Add'} ${noun}`}
      description={note ?? (saved || editing ? 'Change anything that isn’t right.' : { spent: 'What did you spend, and on what?', refund: 'A refund lowers the total for its category.', in: 'Pay, deposits and other money you received.' }[type])}
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {types.length > 0 && (
          <div role="group" aria-label="What are you recording?" className="grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-surface-2 p-1">
            {types.map((t) => (
              <button key={t.id} type="button" aria-pressed={type === t.id} onClick={() => setType(t.id)}
                className={cn('h-10 rounded-md text-sm font-semibold cursor-pointer', type === t.id ? 'bg-hero text-white' : 'text-muted hover:text-fg')}>{t.label}</button>
            ))}
          </div>
        )}
        <Input label="Description" placeholder={type === 'in' ? 'e.g. December pay' : type === 'refund' ? 'e.g. Returned shoes' : 'e.g. Groceries at Trader Joe’s'} value={title} autoFocus
          onChange={(e) => setTitle(e.target.value)} error={show('title')} />
        <Input label="Amount" inputMode="decimal" placeholder="0.00" value={amount}
          onChange={(e) => setAmount(e.target.value)} error={show('amount')} left={<DollarSign className="h-4 w-4" />} />
        {type === 'in' ? (
          <Select label="Kind" value={kind} onChange={(e) => setKind(e.target.value)}>
            {KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
          </Select>
        ) : (
          <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
            {options.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        )}
        <Input label="Date" type="date" value={date} max="9999-12-31"
          onChange={(e) => setDate(e.target.value)} error={show('date')} />

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving} className="flex-1">{saved ? 'Save changes' : `Add ${noun}`}</Button>
        </div>
      </form>
    </Sheet>
  );
}
