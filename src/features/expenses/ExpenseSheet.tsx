import { useEffect, useState, type FormEvent } from 'react';
import { DollarSign } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Input, Select, Sheet } from '@/shared/ui';
import { createExpense, updateExpense, type EntryKind, type Expense } from './expenseService';
import { CATEGORIES, INCOME_SOURCES, cn, toISODate } from '@/shared/utils';
import { roundMoney } from '@/shared/money';

type Props = { open: boolean; editing: Expense | null; note?: string; onClose: () => void; onSaved: () => void };

const today = () => toISODate(new Date());

const KINDS: { kind: EntryKind; label: string; noun: string; prompt: string; placeholder: string }[] = [
  { kind: 'EXPENSE', label: 'Expense', noun: 'expense', prompt: 'What did you spend, and on what?', placeholder: 'e.g. Groceries at Trader Joe’s' },
  { kind: 'REFUND', label: 'Refund', noun: 'refund', prompt: 'What money came back? It comes off that category’s spending.', placeholder: 'e.g. Returned shoes at Nike' },
  { kind: 'INCOME', label: 'Income', noun: 'income', prompt: 'What money did you receive? It doesn’t count as spending.', placeholder: 'e.g. Paycheck from Acme' },
];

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
  const type = KINDS.find((k) => k.kind === kind)!;
  const { noun } = type;
  const income = kind === 'INCOME';
  const Noun = noun[0].toUpperCase() + noun.slice(1);
  const errors = {
    title: !title.trim() ? `Give this ${noun} a name` : '',
    amount: !amount || !Number.isFinite(n) || n <= 0 ? 'Enter an amount greater than 0' : '',
    date: !date ? 'Pick a date' : '',
  };
  const show = (k: keyof typeof errors) => (submitted ? errors[k] : '');

  const list = income ? INCOME_SOURCES : CATEGORIES;
  const options = list.includes(category) ? list : [...list, category];

  // Income and spending use different lists, so switching type picks a valid first choice.
  const changeKind = (k: EntryKind) => {
    setKind(k);
    const next = k === 'INCOME' ? INCOME_SOURCES : CATEGORIES;
    if (!next.includes(category)) setCategory(k === 'INCOME' ? 'Paycheck' : 'Food');
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;
    setSaving(true);
    const payload = { title: title.trim(), amount: roundMoney(n), category, date, kind };
    try {
      if (editing?.id !== undefined) await updateExpense(editing.id, payload);
      else await createExpense(payload);
      toast.success(editing?.id !== undefined ? `${Noun} updated` : `${Noun} added`);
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
      description={note ?? (editing ? 'Change anything that isn’t right.' : type.prompt)}
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <div role="radiogroup" aria-label="Type" className="grid grid-cols-3 gap-1 rounded-lg bg-surface-2 p-1">
          {KINDS.map((k) => (
            <button key={k.kind} type="button" role="radio" aria-checked={kind === k.kind} onClick={() => changeKind(k.kind)}
              className={cn('h-10 rounded-md text-sm font-semibold cursor-pointer',
                kind === k.kind ? cn('bg-surface shadow-sm', k.kind === 'EXPENSE' ? 'text-fg' : 'text-success') : 'text-muted hover:text-fg')}>
              {k.label}
            </button>
          ))}
        </div>
        <Input label="Description" placeholder={type.placeholder} value={title} autoFocus
          onChange={(e) => setTitle(e.target.value)} error={show('title')} />
        <Input label="Amount" inputMode="decimal" placeholder="0.00" value={amount}
          onChange={(e) => setAmount(e.target.value)} error={show('amount')} left={<DollarSign className="h-4 w-4" />} />
        <Select label={income ? 'Source' : kind === 'REFUND' ? 'Category it was bought in' : 'Category'} value={category} onChange={(e) => setCategory(e.target.value)}>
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
