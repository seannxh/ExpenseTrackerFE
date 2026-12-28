import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { BadgeDollarSign, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button, ConfirmDialog, Skeleton } from '@/shared/ui';
import { useExpenses } from '@/features/expenses/expenses-context';
import { getApiMessage } from '@/shared/errors';
import { cn, formatDate, formatMoney, toISODate } from '@/shared/utils';
import { claimLine } from './claimText';
import { getWatchedItems, recordPrice, stopWatching, watchItem, type NewWatch, type WatchedItem } from './watchService';
import { sumMoney } from '@/shared/money';

const field = 'mt-1 block h-11 w-full rounded-md border border-line bg-surface px-3 text-base';
const isRefund = (e: object) => (e as { kind?: string }).kind === 'REFUND';
/** Purchases old enough to have left every common refund window aren't worth offering. */
const RECENT_DAYS = 90;

type Draft = { expenseId: string; name: string; store: string; pricePaid: string; purchasedOn: string; returnBy: string };
const emptyDraft = (): Draft => ({ expenseId: '', name: '', store: '', pricePaid: '', purchasedOn: toISODate(new Date()), returnBy: '' });

/** Purchases being watched for a price drop while the store will still refund the difference. */
export default function PriceWatchPage() {
  const { expenses } = useExpenses();
  const [items, setItems] = useState<WatchedItem[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [stopping, setStopping] = useState<WatchedItem | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await getWatchedItems());
    } catch (err) {
      setItems([]);
      toast.error(getApiMessage(err, 'Couldn’t load your watched purchases.'));
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const recent = useMemo(() => {
    const cutoff = toISODate(new Date(Date.now() - RECENT_DAYS * 86_400_000));
    return expenses.filter((e) => e.id != null && !isRefund(e) && e.date.slice(0, 10) >= cutoff).slice(0, 50);
  }, [expenses]);
  const back = sumMoney((items ?? []).filter((i) => i.claimable), (i) => i.savings);

  const replace = (next: WatchedItem) => setItems((list) => (list ?? []).map((i) => (i.id === next.id ? next : i)));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const fromExpense = draft.expenseId !== '';
    const body: NewWatch = fromExpense ? { expenseId: Number(draft.expenseId) } : {};
    if (draft.name.trim()) body.name = draft.name.trim();
    if (!fromExpense) {
      body.store = draft.store.trim();
      body.pricePaid = Number(draft.pricePaid);
      body.purchasedOn = draft.purchasedOn;
    } else if (draft.pricePaid) {
      body.pricePaid = Number(draft.pricePaid); // one item out of a bigger receipt
    }
    if (draft.returnBy) body.returnBy = draft.returnBy;
    setSaving(true);
    try {
      const added = await watchItem(body);
      setItems((list) => [added, ...(list ?? [])]);
      setDraft(null);
      toast.success(`Watching ${added.name}.`);
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t start watching that. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmStop = async () => {
    if (!stopping) return;
    try {
      await stopWatching(stopping.id);
      setItems((list) => (list ?? []).filter((i) => i.id !== stopping.id));
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t stop watching that. Please try again.'));
    }
    setStopping(null);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Price watch</h1>
          <p className="mt-1 max-w-xl text-pretty text-[15px] text-muted">
            Stores like Target and Best Buy give back the difference if their price drops soon after you buy. Watch a purchase,
            and Ledgerly reminds you before the window closes.
          </p>
        </div>
        {!draft && <Button onClick={() => setDraft(emptyDraft())}>Watch a purchase</Button>}
      </div>

      {back > 0 && (
        <p className="mt-6 flex items-center gap-2 rounded-lg bg-surface-2 p-4 text-[15px] font-semibold">
          <BadgeDollarSign className="h-5 w-5 text-brand" aria-hidden /> You could get {formatMoney(back)} back.
        </p>
      )}

      {draft && (
        <form onSubmit={submit} className="mt-6 grid gap-4 rounded-lg bg-surface-2 p-4 sm:grid-cols-2">
          <label className="text-sm font-medium sm:col-span-2">From a purchase
            <select value={draft.expenseId} onChange={(e) => setDraft({ ...draft, expenseId: e.target.value })} className={field}>
              <option value="">None, I’ll type it in</option>
              {recent.map((e) => <option key={e.id} value={e.id}>{e.title}, {formatMoney(e.amount)}, {formatDate(e.date)}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">What you bought
            <input value={draft.name} required={!draft.expenseId} placeholder="AirPods Pro" onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={field} />
          </label>
          {!draft.expenseId && (
            <label className="text-sm font-medium">Store
              <input value={draft.store} required placeholder="Target" onChange={(e) => setDraft({ ...draft, store: e.target.value })} className={field} />
            </label>
          )}
          <label className="text-sm font-medium">{draft.expenseId ? 'Price of this item (if not the whole purchase)' : 'Price you paid'}
            <input inputMode="decimal" autoComplete="off" value={draft.pricePaid} required={!draft.expenseId} placeholder="199.99"
              onChange={(e) => setDraft({ ...draft, pricePaid: e.target.value })} className={field} />
          </label>
          {!draft.expenseId && (
            <label className="text-sm font-medium">Bought on
              <input type="date" value={draft.purchasedOn} required max={toISODate(new Date())} onChange={(e) => setDraft({ ...draft, purchasedOn: e.target.value })} className={field} />
            </label>
          )}
          <label className="text-sm font-medium">Return by (optional)
            <input type="date" value={draft.returnBy} onChange={(e) => setDraft({ ...draft, returnBy: e.target.value })} className={field} />
            <span className="mt-1 block text-xs font-normal text-muted">Leave it empty and Ledgerly guesses for Target, Best Buy, Amazon and Walmart. Your receipt has the real date.</span>
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" loading={saving}>Start watching</Button>
            <Button variant="ghost" onClick={() => setDraft(null)}>Cancel</Button>
          </div>
        </form>
      )}

      <section aria-label="Watched purchases" className="mt-8">
        {items === null ? (
          <div className="grid gap-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
        ) : items.length === 0 ? (
          !draft && <p className="text-[15px] text-muted">Nothing watched yet. Start with something you bought recently, like electronics or a gift.</p>
        ) : (
          <ul className="grid gap-3">
            {items.map((item) => <WatchedRow key={item.id} item={item} onChange={replace} onStop={() => setStopping(item)} />)}
          </ul>
        )}
      </section>

      <ConfirmDialog open={!!stopping} title="Stop watching?" confirmLabel="Stop watching"
        message={stopping ? `Ledgerly will stop reminding you about ${stopping.name}.` : ''}
        onConfirm={confirmStop} onCancel={() => setStopping(null)} />
    </div>
  );
}

function WatchedRow({ item, onChange, onStop }: { item: WatchedItem; onChange: (i: WatchedItem) => void; onStop: () => void }) {
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);
  const n = Number(price);
  const valid = price !== '' && Number.isFinite(n) && n > 0;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    try {
      onChange(await recordPrice(item.id, n));
      setPrice('');
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t save that price. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className={cn('rounded-lg border bg-surface p-4', item.claimable ? 'border-brand' : 'border-line')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">{item.name}</p>
          <p className="text-sm text-muted">{item.store} · paid {formatMoney(item.pricePaid)} on {formatDate(item.purchasedOn)}
            {item.lowestSeenPrice != null && <> · lowest seen {formatMoney(item.lowestSeenPrice)}</>}</p>
        </div>
        <button onClick={onStop} aria-label={`Stop watching ${item.name}`} className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg cursor-pointer">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      <p className={cn('mt-2 text-[15px]', item.claimable && 'font-semibold text-brand')}>{claimLine(item)}</p>
      {item.claimHow !== 'CLOSED' && (
        <form onSubmit={save} className="mt-3 flex flex-wrap items-center gap-2">
          <label className="text-sm text-muted" htmlFor={`seen-${item.id}`}>Saw it cheaper?</label>
          <input id={`seen-${item.id}`} inputMode="decimal" autoComplete="off" placeholder="Price now" value={price} onChange={(e) => setPrice(e.target.value)}
            className="h-9 w-28 rounded-md border border-line bg-surface px-3 text-base" />
          <Button type="submit" size="sm" variant="secondary" disabled={!valid} loading={busy}>Save price</Button>
        </form>
      )}
    </li>
  );
}
