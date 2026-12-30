import { memo, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUp, MessageCircle, X } from 'lucide-react';
import { toast } from 'sonner';
import { sendChatMessage, type ChatTurn, type DraftExpense } from './chatService';
import { createExpense } from '@/features/expenses/expenseService';
import { useExpenses, type Marks } from '@/features/expenses/expenses-context';
import { getApiMessage } from '@/shared/errors';
import { budgetStatus, findInsights, weeklyCheckIn } from './insights';
import { monthKey } from '@/shared/analytics';
import { cn, formatDate, formatMoney } from '@/shared/utils';
import { Button, Skeleton } from '@/shared/ui';
import { isDemo } from '@/demo/flag';

type DraftStatus = 'pending' | 'saving' | 'saved' | 'cancelled';
type Msg = { role: 'user' | 'assistant'; content: string; cited?: Marks; drafts?: { expense: DraftExpense; status: DraftStatus }[] };
type Draft = NonNullable<Msg['drafts']>[number];

const SUGGESTIONS = ['How much did I spend on dining out?', 'What are my biggest categories?', 'I spent $12 on lunch'];
const MAX_HISTORY = 10;

/** An expense the assistant drafted. Nothing is saved until the user saves it here. */
function DraftSlip({ draft, onConfirm, onCancel }: { draft: Draft; onConfirm: () => void; onCancel: () => void }) {
  const { expense, status } = draft;
  const open = status === 'pending' || status === 'saving';
  return (
    <div className="mt-3 rounded-lg bg-bg p-4" aria-label="Drafted expense">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 break-words font-semibold">{expense.title}</p>
        <p className="text-lg font-bold tabular-nums">{formatMoney(Number(expense.amount))}</p>
      </div>
      <p className="text-sm text-muted">{expense.category}, {formatDate(expense.date)}</p>
      {open ? (
        <div className="mt-4 flex gap-2">
          <Button onClick={onConfirm} loading={status === 'saving'} className="flex-1">Save expense</Button>
          <Button variant="secondary" onClick={onCancel} disabled={status === 'saving'}>Discard</Button>
        </div>
      ) : (
        <p className="mt-3 text-sm font-semibold">{status === 'saved' ? 'Saved to your expenses' : 'Discarded. Nothing was saved.'}</p>
      )}
    </div>
  );
}

/** Docked beside the ledger on wide screens, a full-height sheet elsewhere. */
export default memo(function Assistant({ open, onOpen, onClose }: { open: boolean; onOpen: () => void; onClose: () => void }) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Msg[]>([]);
  const [sending, setSending] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const { expenses, loading, reload, marks, setMarks, budgets } = useExpenses();
  const navigate = useNavigate();
  const insights = useMemo(() => {
    const month = monthKey(new Date());
    const week = weeklyCheckIn(expenses);
    const tight = budgetStatus(expenses, budgets, month).filter((b) => b.level > 0).sort((a, b) => b.level - a.level)
      .map((b) => ({ key: `budget-${b.category}`, title: b.text, detail: b.detail, ids: b.ids }));
    return [...(week ? [week] : []), ...tight, ...findInsights(expenses, month)].slice(0, 5);
  }, [expenses, budgets]);

  useEffect(() => {
    if (messages.length) scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [messages, sending]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const point = (m: Marks) => { setMarks(m); navigate('/dashboard'); onClose(); };

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || sending) return;
    // Recent turns, so follow-ups like "yes, add it" make sense.
    const history: ChatTurn[] = messages.slice(-MAX_HISTORY).map(({ role, content }) => ({ role, content }));
    setMessages((m) => [...m, { role: 'user', content: message }]);
    setInput('');
    setSending(true);
    try {
      const { reply, drafts, cited } = await sendChatMessage(message, history);
      setMessages((m) => [...m, {
        role: 'assistant',
        content: reply || 'I don’t have an answer for that yet.',
        ...(cited.length ? { cited: { label: 'Behind that answer', ids: cited, evidence: true } } : {}),
        ...(drafts.length ? { drafts: drafts.map((expense) => ({ expense, status: 'pending' as const })) } : {}),
      }]);
    } catch (err) {
      console.error('[chat] error', err);
      setMessages((m) => [...m, { role: 'assistant', content: getApiMessage(err, 'That didn’t go through. Try sending it again.') }]);
    } finally {
      setSending(false);
    }
  };

  const setDraftStatus = (index: number, n: number, status: DraftStatus) =>
    setMessages((m) => m.map((msg, i) => (i === index ? { ...msg, drafts: msg.drafts?.map((d, k) => (k === n ? { ...d, status } : d)) } : msg)));

  /** The only place a chat-drafted expense gets saved: the normal create endpoint, after the user agrees. */
  const confirmDraft = async (index: number, n: number) => {
    const draft = messages[index]?.drafts?.[n];
    if (!draft || draft.status !== 'pending') return;
    setDraftStatus(index, n, 'saving');
    try {
      const saved = await createExpense(draft.expense);
      setDraftStatus(index, n, 'saved');
      await reload();
      if (saved?.id !== undefined) setMarks({ label: 'Just added', ids: [saved.id] });
    } catch (err) {
      console.error('[chat] save draft failed', err);
      setDraftStatus(index, n, 'pending');
      toast.error(getApiMessage(err, 'Couldn’t save that expense. Please try again.'));
    }
  };

  const onSubmit = (e: FormEvent) => { e.preventDefault(); send(input); };

  return (
    <>
      {!open && (
        <button onClick={onOpen} className="fixed bottom-5 right-4 z-30 flex h-13 items-center gap-2 rounded-lg bg-brand px-5 font-semibold text-brand-fg shadow-lg shadow-black/15 active:scale-[0.97] xl:hidden cursor-pointer">
          <MessageCircle className="h-5 w-5" aria-hidden /> Ask Ledgerly
        </button>
      )}
      <aside aria-label="Assistant" className={cn('fixed inset-y-0 right-0 z-40 w-full flex-col bg-surface-2 sm:w-[400px] xl:flex', open ? 'flex' : 'hidden')}>
        <header className="flex h-18 shrink-0 items-center justify-between px-6">
          <h2 className="text-xl font-bold">Worth a look</h2>
          <button onClick={onClose} aria-label="Close assistant" className="grid h-11 w-11 place-items-center rounded-md hover:bg-brand-soft xl:hidden cursor-pointer"><X className="h-5 w-5" /></button>
        </header>

        <div ref={scroller} className="flex-1 overflow-y-auto overscroll-contain px-6 pb-6">
          {loading ? <Skeleton className="h-40" /> : insights.length ? (
            <ul className="space-y-6">
              {insights.map((s) => {
                const on = marks?.label === s.title;
                return (
                  <li key={s.key}>
                    <p className="font-semibold leading-snug">{s.title}</p>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{s.detail}</p>
                    <button onClick={() => (on ? setMarks(null) : point({ label: s.title, ids: s.ids, evidence: true }))} aria-pressed={on}
                      className="min-h-11 text-[15px] font-semibold underline decoration-muted underline-offset-4 hover:decoration-fg cursor-pointer">
                      {on ? 'Hide these' : s.ids.length === 1 ? 'Show the expense' : `Show the ${s.ids.length} expenses`}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : <p className="text-muted">Nothing stands out yet. Once you’ve recorded a month or two, anything unusual will show up here.</p>}

          <div className="mt-8 space-y-5" role="log" aria-live="polite">
            {messages.map((m, i) => (m.role === 'user'
              ? <p key={i} className="ml-10 w-fit max-w-full justify-self-end break-words rounded-lg bg-brand px-4 py-2.5 text-[15px] text-brand-fg">{m.content}</p>
              : (
                <div key={i} className="text-[15px] leading-relaxed">
                  <p className="whitespace-pre-wrap break-words">{m.content}</p>
                  {m.cited && <button onClick={() => point(m.cited!)} className="min-h-11 font-semibold underline decoration-muted underline-offset-4 hover:decoration-fg cursor-pointer">Show me {m.cited.ids.length === 1 ? 'the expense' : `the ${m.cited.ids.length} expenses`}</button>}
                  {m.drafts?.map((draft, n) => <DraftSlip key={n} draft={draft} onConfirm={() => confirmDraft(i, n)} onCancel={() => setDraftStatus(i, n, 'cancelled')} />)}
                </div>
              )))}
            {sending && <p className="text-[15px] text-muted">Looking through your expenses…</p>}
          </div>
        </div>

        <div className="shrink-0 border-t border-line px-6 pb-5 pt-4">
          {messages.length === 0 && (
            <div className="mb-3 flex flex-col items-start">
              {SUGGESTIONS.map((s) => <button key={s} onClick={() => send(s)} className="min-h-10 text-left text-[15px] text-muted hover:text-fg cursor-pointer">{s}</button>)}
            </div>
          )}
          <form onSubmit={onSubmit} className="flex gap-2">
            <input id="ask" name="message" autoComplete="off" value={input} onChange={(e) => setInput(e.target.value)} maxLength={2000} placeholder="Ask, or log an expense…" aria-label="Message"
              className="h-12 min-w-0 flex-1 rounded-md border border-line bg-bg px-4 text-base" />
            <Button type="submit" aria-label="Send" disabled={!input.trim() || sending} className="h-12 w-12 px-0"><ArrowUp className="h-5 w-5" /></Button>
          </form>
          {isDemo && <p className="mt-3 text-[13px] text-muted">This is a demo with sample data, so replies are scripted rather than written by a live model.</p>}
        </div>
      </aside>
    </>
  );
});
