import { useMemo, useState, type ChangeEvent } from 'react';
import { FileUp } from 'lucide-react';
import { Button, Sheet } from '@/shared/ui';
import { guessCategory, isTransfer, readStatement, toExpense, type Statement } from './statement';
import { CATEGORIES, formatDate, formatMoney } from '@/shared/utils';
import type { Expense } from '@/features/expenses/expenseService';
import type { NewExpense } from '@/features/expenses/moneyService';
import { sumMoney } from '@/shared/money';

const LIMIT = 1000; // the server's limit per import
const FIRST = 60;

const SAMPLE = `Date,Description,Amount
12/22/2026,CORNER MARKET #204,-54.18
12/22/2026,BLUE DOOR COFFEE,-5.75
12/23/2026,SHELL OIL 5521,-41.02
12/24/2026,PAYMENT THANK YOU,350.00
12/26/2026,NETFLIX.COM,-15.49`;

/** Turns a bank or card CSV into expenses. The file is read in the browser; only the rows the user keeps are sent. */
export default function ImportSheet({ open, demo, expenses, onClose, onImport }: {
  open: boolean; demo: boolean; expenses: Expense[]; onClose: () => void; onImport: (rows: NewExpense[]) => Promise<boolean>;
}) {
  const [statement, setStatement] = useState<Statement | null>(null);
  const [negative, setNegative] = useState(true);
  const [edits, setEdits] = useState<Record<number, { off?: boolean; category?: string }>>({});
  const [all, setAll] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const known = useMemo(() => new Map([...expenses].reverse().map((e) => [e.title.trim().toLowerCase(), e.category])), [expenses]);
  const lines = useMemo(() => (statement?.rows ?? [])
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => (r.amount < 0) === negative)
    .map(({ r, i }) => ({
      i, r, off: edits[i]?.off ?? isTransfer(r.title), category: edits[i]?.category ?? guessCategory(r.title, known),
    })), [statement, negative, edits, known]);
  const chosen = lines.filter((l) => !l.off);

  const load = (text: string) => {
    setError(''); setEdits({}); setAll(false);
    try {
      const s = readStatement(text);
      setStatement(s); setNegative(s.spendingIsNegative);
    } catch (e) {
      setStatement(null); setError((e as Error).message);
    }
  };
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // so the same file can be picked again
    if (file) load(await file.text());
  };
  const edit = (i: number, change: { off?: boolean; category?: string }) => setEdits((m) => ({ ...m, [i]: { ...m[i], ...change } }));
  const close = () => { setStatement(null); setError(''); onClose(); };
  const submit = async () => {
    setBusy(true);
    if (await onImport(chosen.map((l) => toExpense(l.r, l.category)))) close();
    setBusy(false);
  };

  return (
    <Sheet open={open} onClose={close} title="Import a statement" description="Download a CSV from your bank or card’s website, then pick it here.">
      <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line p-4 text-center font-semibold hover:border-brand focus-within:border-brand">
        <FileUp className="h-5 w-5 text-brand" aria-hidden />
        {statement ? 'Pick a different file' : 'Choose a CSV file'}
        <input type="file" accept=".csv,text/csv,text/plain" onChange={pick} className="sr-only" />
      </label>
      {demo && !statement && <Button variant="secondary" className="mt-3 w-full" onClick={() => load(SAMPLE)}>Try it with a sample statement</Button>}
      {error && <p role="alert" className="mt-4 rounded-md bg-danger-soft px-4 py-3 text-danger">{error}</p>}
      {statement && (
        <>
          <p className="mt-5 text-[15px] text-muted">
            Uncheck anything you don’t want. Card payments and transfers start unchecked, because they aren’t spending.
            {statement.unreadable > 0 && ` ${statement.unreadable} line${statement.unreadable === 1 ? '' : 's'} couldn’t be read and will be left out.`}
          </p>
          {lines.length < statement.rows.length && (
            <button onClick={() => setNegative((n) => !n)} className="min-h-11 text-[15px] font-semibold underline decoration-muted underline-offset-4 cursor-pointer">
              {negative === statement.spendingIsNegative ? 'Not your spending? Show the other lines' : 'Back to spending'}
            </button>
          )}
          <ul className="mt-1 divide-y divide-line border-y border-line">
            {(all ? lines : lines.slice(0, FIRST)).map(({ i, r, off, category }) => (
              <li key={i} className={`grid grid-cols-[auto_1fr_auto] items-center gap-x-3 py-3 ${off ? 'text-muted' : ''}`}>
                <input type="checkbox" checked={!off} onChange={(e) => edit(i, { off: !e.target.checked })} aria-label={`Import ${r.title}`} className="h-5 w-5 accent-brand" />
                <span className="min-w-0 truncate font-medium" title={r.title}>{r.title}</span>
                <span className="text-right font-semibold tabular-nums">{formatMoney(Math.abs(r.amount))}</span>
                <span className="col-start-2 text-sm text-muted">{formatDate(r.date)}</span>
                <select value={category} disabled={off} onChange={(e) => edit(i, { category: e.target.value })} aria-label={`Category for ${r.title}`}
                  className="h-11 max-w-36 rounded-md border border-line bg-surface px-2 text-base sm:text-sm">
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </li>
            ))}
          </ul>
          {!lines.length && <p className="py-4 text-muted">There’s no spending in this view of the file.</p>}
          {!all && lines.length > FIRST && <Button variant="ghost" className="mt-2 w-full" onClick={() => setAll(true)}>Show all {lines.length}</Button>}
          <div className="sticky -bottom-5 -mx-6 mt-4 border-t border-line bg-surface px-6 py-4">
            {chosen.length > LIMIT && <p role="alert" className="mb-3 text-danger">You can import {LIMIT} at a time. Export a shorter date range and try again.</p>}
            <Button className="w-full" loading={busy} disabled={!chosen.length || chosen.length > LIMIT} onClick={submit}>
              Import {chosen.length} expense{chosen.length === 1 ? '' : 's'}, {formatMoney(sumMoney(chosen, (l) => Math.abs(l.r.amount)))}
            </Button>
          </div>
        </>
      )}
    </Sheet>
  );
}
