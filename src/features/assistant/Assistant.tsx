import { memo, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUp, Camera, MessageCircle, X } from 'lucide-react';
import { toast } from 'sonner';
import { sendChatMessage, type ChatTurn, type DraftExpense } from './chatService';
import { createExpense, deleteExpense, type Expense } from '@/features/expenses/expenseService';
import { receiptProblem, useExpenses, type Marks } from '@/features/expenses/expenses-context';
import { ReceiptButton } from '@/features/expenses/ReceiptButton';
import { getApiMessage } from '@/shared/errors';
import { budgetStatus, findInsights, weeklyCheckIn } from './insights';
import { monthKey } from '@/shared/analytics';
import { cn, formatDate, formatMoney } from '@/shared/utils';
import { Button } from '@/shared/ui';
import { Loading } from '@/shared/PageLoader';
import { useKeyboardSpace } from '@/shared/useKeyboardSpace';
import { isDemo } from '@/demo/flag';

type DraftStatus = 'pending' | 'saving' | 'saved' | 'cancelled';
/** An expense saved from a receipt photo in the chat. */
type Receipt = { expense: Expense; status: 'saved' | 'removing' | 'removed' };
/** `failed`: why this message didn't go through. It stays in the chat, with its `photo` if it had one, ready to send again. */
type Msg = { role: 'user' | 'assistant'; content: string; failed?: string; photo?: File; receipt?: Receipt; cited?: Marks; drafts?: { expense: DraftExpense; status: DraftStatus }[] };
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

/** Docked beside the ledger on wide screens, a sheet at the side on smaller ones, and a chat popup over the page on phones. */
export default memo(function Assistant({ open, onOpen, onClose }: { open: boolean; onOpen: () => void; onClose: () => void }) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Msg[]>([]);
  /** What it's busy with, in words, or null. */
  const [sending, setSending] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const askButton = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const { expenses, loading, refresh, marks, setMarks, budgets, scanQuietly, scanning, openEdit } = useExpenses();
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
  }, [messages, sending, open]);

  useKeyboardSpace(open, panel);
  useEffect(() => {
    if (open) panel.current?.focus({ preventScroll: true });
    else if (wasOpen.current) askButton.current?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    // Escape in the expense form on top of the chat only closes that form.
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[aria-modal="true"]')) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const point = (m: Marks) => { setMarks(m); navigate('/dashboard'); onClose(); };

  const send = async (text: string, again?: Msg) => {
    const message = text.trim();
    if (!message || sending) return;
    // Recent turns, so follow-ups like "yes, add it" make sense.
    const history: ChatTurn[] = messages.filter((m) => !m.failed).slice(-MAX_HISTORY).map(({ role, content }) => ({ role, content }));
    const mine: Msg = { role: 'user', content: message };
    setMessages((m) => [...m.filter((x) => x !== again), mine]);
    if (!again) setInput('');
    setSending('Looking through your expenses…');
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
      const failed = getApiMessage(err, 'Please try again.');
      setMessages((m) => m.map((x) => (x === mine ? { ...x, failed } : x)));
    } finally {
      setSending(null);
    }
  };

  /** Reads a receipt without leaving the chat. An unclear date opens the form, like everywhere else. */
  const sendReceipt = async (photo: File, again?: Msg) => {
    if (sending || scanning) return;
    const mine: Msg = { role: 'user', content: 'Here’s a receipt.', photo };
    setMessages((m) => [...m.filter((x) => x !== again), mine]);
    setSending('Reading your receipt…');
    try {
      const saved = await scanQuietly(photo);
      setMessages((m) => [...m, saved ? {
        role: 'assistant',
        content: `Saved ${saved.title}, ${formatMoney(saved.amount)}.`,
        receipt: { expense: saved, status: 'saved' },
      } : { role: 'assistant', content: 'The date on this receipt isn’t clear, so I opened it for you to check. Nothing is saved until you save it there.' }]);
    } catch (err) {
      console.error('[chat] receipt failed', err);
      const failed = receiptProblem(err);
      setMessages((m) => m.map((x) => (x === mine ? { ...x, failed } : x)));
    } finally {
      setSending(null);
    }
  };

  const undoReceipt = async (index: number, { expense }: Receipt) => {
    const mark = (status: Receipt['status']) => setMessages((m) => m.map((x, i) => (i === index ? { ...x, receipt: { expense, status } } : x)));
    mark('removing');
    try {
      await deleteExpense(expense.id!, true);
      mark('removed');
      await refresh();
    } catch (err) {
      mark('saved');
      toast.error(getApiMessage(err, 'Couldn’t undo that. Check your transactions.'));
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
      const saved = await createExpense(draft.expense, true);
      setDraftStatus(index, n, 'saved');
      await refresh();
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
        <button ref={askButton} onClick={onOpen} className="fixed bottom-5 right-4 z-30 flex h-13 items-center gap-2 rounded-lg bg-brand px-5 font-semibold text-brand-fg shadow-lg shadow-black/15 active:scale-[0.97] xl:hidden cursor-pointer">
          <MessageCircle className="h-5 w-5" aria-hidden /> Ask Ledgerly
        </button>
      )}
      {open && <div aria-hidden onClick={onClose} className="fixed inset-0 z-40 bg-black/30 sm:hidden" />}
      <aside ref={panel} tabIndex={-1} role={open ? 'dialog' : undefined} aria-label="Assistant" className={cn(
        'fixed z-40 flex-col bg-surface-2 outline-none! sm:inset-y-0 sm:right-0 sm:w-[400px] xl:flex',
        'max-sm:inset-x-3 max-sm:bottom-[calc(var(--kb,0px)+0.75rem)] max-sm:h-[min(34rem,calc(var(--vvh,100dvh)-1.5rem))] max-sm:origin-bottom-right max-sm:overflow-hidden max-sm:rounded-2xl max-sm:border max-sm:border-line max-sm:shadow-2xl max-sm:shadow-black/40',
        open ? 'flex max-sm:animate-[pop-in_.2s_ease-out_both]' : 'hidden')}>
        <header className="flex h-18 shrink-0 items-center justify-between px-6 max-sm:h-14 max-sm:border-b max-sm:border-line max-sm:pl-5 max-sm:pr-2">
          <h2 className="text-xl font-bold max-sm:text-lg"><span className="sm:hidden">Ask Ledgerly</span><span className="max-sm:hidden">Worth a look</span></h2>
          <button onClick={onClose} aria-label="Close assistant" className="grid h-11 w-11 place-items-center rounded-md hover:bg-brand-soft xl:hidden cursor-pointer"><X className="h-5 w-5" /></button>
        </header>

        <div ref={scroller} className="flex-1 overflow-y-auto overscroll-contain px-6 pb-6 max-sm:px-5 max-sm:pt-4">
          {loading ? <p className="text-muted">Looking through your expenses…</p> : insights.length ? (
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
              ? (
                <div key={i} className="ml-10 flex flex-col items-end gap-1">
                  <p className={cn('w-fit max-w-full break-words rounded-lg px-4 py-2.5 text-[15px]', m.photo && 'flex items-center gap-2', m.failed ? 'border border-danger bg-bg' : 'bg-brand text-brand-fg')}>{m.photo && <Camera className="h-4 w-4 shrink-0" aria-hidden />}{m.content}</p>
                  {m.failed && (
                    <p role="alert" className="text-right text-xs text-danger">
                      {m.photo ? '' : 'Not sent. '}{m.failed}{' '}
                      <button onClick={() => (m.photo ? sendReceipt(m.photo, m) : send(m.content, m))} disabled={!!sending} className="min-h-8 px-1 font-semibold underline underline-offset-2 cursor-pointer">Try again</button>
                    </p>
                  )}
                </div>
              )
              : (
                <div key={i} className="text-[15px] leading-relaxed">
                  <p className="whitespace-pre-wrap break-words">{m.content}</p>
                  {m.cited && <button onClick={() => point(m.cited!)} className="min-h-11 font-semibold underline decoration-muted underline-offset-4 hover:decoration-fg cursor-pointer">Show me {m.cited.ids.length === 1 ? 'the expense' : `the ${m.cited.ids.length} expenses`}</button>}
                  {m.receipt && (m.receipt.status === 'removed' ? <p className="mt-1 text-sm text-muted">Undone. It’s no longer in your expenses.</p> : (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Button size="sm" variant="secondary" loading={m.receipt.status === 'removing'} onClick={() => undoReceipt(i, m.receipt!)}>Undo</Button>
                      <Button size="sm" variant="secondary" disabled={m.receipt.status === 'removing'} onClick={() => openEdit(expenses.find((e) => e.id === m.receipt!.expense.id) ?? m.receipt!.expense)}>Edit</Button>
                    </div>
                  ))}
                  {m.drafts?.map((draft, n) => <DraftSlip key={n} draft={draft} onConfirm={() => confirmDraft(i, n)} onCancel={() => setDraftStatus(i, n, 'cancelled')} />)}
                </div>
              )))}
            {sending && <div><p className="text-[15px] text-muted">{sending}</p><Loading label={sending} className="mt-3 min-h-14 justify-start" /></div>}
          </div>
        </div>

        <div className="shrink-0 border-t border-line px-6 pb-5 pt-4 max-sm:px-4 max-sm:pb-4 max-sm:pt-3">
          {messages.length === 0 && (
            <div className="mb-3 flex flex-col items-start">
              {SUGGESTIONS.map((s) => <button key={s} onClick={() => send(s)} className="min-h-10 text-left text-[15px] text-muted hover:text-fg cursor-pointer">{s}</button>)}
            </div>
          )}
          <form onSubmit={onSubmit} className="flex gap-2">
            <input id="ask" name="message" autoComplete="off" value={input} onChange={(e) => setInput(e.target.value)} maxLength={2000} placeholder="Ask, or log an expense…" aria-label="Message"
              className="h-12 min-w-0 flex-1 rounded-md border border-line bg-bg px-4 text-base max-sm:px-3" />
            <ReceiptButton name="Snap a receipt" onPhoto={sendReceipt} disabled={!!sending || scanning} className="grid h-12 w-12 shrink-0 place-items-center rounded-md border border-line bg-bg text-brand hover:bg-brand-soft">
              <Camera className="h-5 w-5" aria-hidden />
            </ReceiptButton>
            <Button type="submit" aria-label="Send" disabled={!input.trim() || !!sending} className="h-12 w-12 px-0"><ArrowUp className="h-5 w-5" /></Button>
          </form>
          {isDemo && <p className="mt-3 text-[13px] text-muted">This is a demo with sample data, so replies are scripted rather than written by a live model.</p>}
        </div>
      </aside>
    </>
  );
});
