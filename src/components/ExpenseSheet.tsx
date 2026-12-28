import { useEffect, useState, type FormEvent } from 'react';
import { DollarSign } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Input, Select, Sheet } from './ui';
import { createExpense, updateExpense, type Expense } from '../services/expenseService';
import { CATEGORIES, toISODate } from '../lib/utils';

type Props = { open: boolean; editing: Expense | null; note?: string; onClose: () => void; onSaved: () => void };

const today = () => toISODate(new Date());

/** Slide-over form used for both adding and editing an expense. */
export default function ExpenseSheet({ open, editing, note, onClose, onSaved }: Props) {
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
    setTitle(editing?.title ?? '');
    setAmount(editing ? String(editing.amount) : '');
    setCategory(editing?.category ?? 'Food');
    setDate(editing ? editing.date.slice(0, 10) : today());
  }, [open, editing]);

  const n = Number(amount);
  const errors = {
    title: !title.trim() ? 'Give this expense a name' : '',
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
    const payload = { title: title.trim(), amount: Math.round(n * 100) / 100, category, date };
    try {
      if (editing?.id !== undefined) await updateExpense(editing.id, payload);
      else await createExpense(payload);
      toast.success(editing?.id !== undefined ? 'Expense updated' : 'Expense added');
      onSaved();
    } catch (err: any) {
      console.error('Save expense failed:', err);
      toast.error(err?.response?.data?.message || err?.response?.data?.error || 'Couldn’t save that expense. Please try again.');
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={editing?.id !== undefined ? 'Edit expense' : 'Add expense'}
      description={note ?? (editing ? 'Change anything that isn’t right.' : 'What did you spend, and on what?')}
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <Input label="Description" placeholder="e.g. Groceries at Trader Joe’s" value={title} autoFocus
          onChange={(e) => setTitle(e.target.value)} error={show('title')} />
        <Input label="Amount" inputMode="decimal" placeholder="0.00" value={amount}
          onChange={(e) => setAmount(e.target.value)} error={show('amount')} left={<DollarSign className="h-4 w-4" />} />
        <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
          {options.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        <Input label="Date" type="date" value={date} max="9999-12-31"
          onChange={(e) => setDate(e.target.value)} error={show('date')} />

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving} className="flex-1">{editing?.id !== undefined ? 'Save changes' : 'Add expense'}</Button>
        </div>
      </form>
    </Sheet>
  );
}
