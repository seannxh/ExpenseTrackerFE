import { useEffect, useState, type FormEvent } from 'react';
import { DollarSign } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Input, Select, Sheet } from '@/shared/ui';
import { createExpense, updateExpense, type EntryKind, type Expense } from './expenseService';
import { CATEGORIES, cn, toISODate } from '@/shared/utils';

type Props = { open: boolean; editing: Expense | null; note?: string; onClose: () => void; onSaved: () => void };

const today = () => toISODate(new Date());

/** Slide-over form used for both adding and editing an expense. */
export default function ExpenseSheet({ open, editing, note, onClose, onSaved }: Props) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [date, setDate] = useState(today());
  const [kind, setKind] = useState<EntryKind>('EXPENSE');
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  // reset form each time the sheet opens
  useEffect(() => {
    if (!open) return;
    setSubmitted(false);
    setSaving(false);
    setTitle(editing?.title ?? '');
    setAmount(editing ? String(editing.amount) : '');
    setCategory(editing?.category ?? 'Food');
    setDate(editing ? editing.date.slice(0, 10) : today());
    setKind(editing?.kind ?? 'EXPENSE');
  }, [open, editing]);

  const n = Number(amount);
  const refund = kind === 'REFUND';
  const noun = refund ? 'refund' : 'expense';
  const errors = {
    title: !title.trim() ? (refund ? 'Say what was refunded' : 'Give this expense a name') : '',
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
    const payload = { title: title.trim(), amount: Math.round(n * 100) / 100, category, date, kind };
    try {
      if (editing?.id !== undefined) await updateExpense(editing.id, payload);
      else await createExpense(payload);
      toast.success(editing?.id !== undefined ? `${refund ? 'Refund' : 'Expense'} updated` : `${refund ? 'Refund' : 'Expense'} added`);
      onSaved();
    } catch (err: any) {
      console.error('Save expense failed:', err);
      toast.error(err?.response?.data?.message || err?.response?.data?.error || `Couldn’t save that ${noun}. Please try again.`);
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={editing?.id !== undefined ? `Edit ${noun}` : `Add ${noun}`}
      description={note ?? (editing ? 'Change anything that isn’t right.'
        : refund ? 'What money came back? It comes off that category’s spending.' : 'What did you spend, and on what?')}
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <div role="radiogroup" aria-label="Type" className="grid grid-cols-2 gap-1 rounded-lg bg-surface-2 p-1">
          {(['EXPENSE', 'REFUND'] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}
              className={cn('h-10 rounded-md text-sm font-semibold cursor-pointer',
                kind === k ? (k === 'REFUND' ? 'bg-surface text-success shadow-sm' : 'bg-surface text-fg shadow-sm') : 'text-muted hover:text-fg')}>
              {k === 'REFUND' ? 'Refund' : 'Expense'}
            </button>
          ))}
        </div>
        <Input label="Description" placeholder={refund ? 'e.g. Returned shoes at Nike' : 'e.g. Groceries at Trader Joe’s'} value={title} autoFocus
          onChange={(e) => setTitle(e.target.value)} error={show('title')} />
        <Input label="Amount" inputMode="decimal" placeholder="0.00" value={amount}
          onChange={(e) => setAmount(e.target.value)} error={show('amount')} left={<DollarSign className="h-4 w-4" />} />
        <Select label={refund ? 'Category it was bought in' : 'Category'} value={category} onChange={(e) => setCategory(e.target.value)}>
          {options.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        <Input label="Date" type="date" value={date} max="9999-12-31"
          onChange={(e) => setDate(e.target.value)} error={show('date')} />

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving} className="flex-1">{editing?.id !== undefined ? 'Save changes' : `Add ${noun}`}</Button>
        </div>
      </form>
    </Sheet>
  );
}
