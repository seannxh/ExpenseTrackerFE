import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, Check, MessageCircle, SendHorizontal, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import { sendChatMessage, type ChatTurn, type DraftExpense } from '../services/chatAiService';
import { createExpense } from '../services/expenseService';
import { useExpenses } from '../lib/expenses-context';
import { getApiMessage } from '../lib/errors';
import { cn } from '../lib/utils';

type DraftStatus = 'pending' | 'saving' | 'saved' | 'cancelled';
type Msg = { role: 'user' | 'assistant'; content: string; draft?: { expense: DraftExpense; status: DraftStatus } };

const GREETING: Msg[] = [{
  role: 'assistant',
  content: 'Hi! I can look up your spending, summarize it, and log new expenses for you. Try "How much did I spend on food this month?" or "I spent $12 on lunch."',
}];
const SUGGESTIONS = ['How much did I spend this month?', 'What are my biggest categories?', 'I spent $12 on lunch today'];
const MAX_HISTORY = 10;

const money = (n: number) => n.toLocaleString(undefined, { style: 'currency', currency: 'USD' });
const prettyDate = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

/** Confirm card for an expense the assistant drafted. Nothing is saved until Confirm is tapped. */
function DraftCard({ draft, onConfirm, onCancel }: {
  draft: NonNullable<Msg['draft']>;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { expense, status } = draft;
  return (
    <div className="mt-2 rounded-xl border border-line bg-surface p-3 text-sm" aria-label="Drafted expense">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{expense.title}</p>
          <p className="text-xs text-muted">{expense.category} · {prettyDate(expense.date)}</p>
        </div>
        <p className="font-semibold tabular-nums">{money(Number(expense.amount))}</p>
      </div>
      {status === 'pending' || status === 'saving' ? (
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={onConfirm} disabled={status === 'saving'}
            className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand text-xs font-semibold text-brand-fg hover:bg-brand-hover disabled:opacity-60 cursor-pointer">
            <Check className="h-3.5 w-3.5" /> {status === 'saving' ? 'Saving…' : 'Confirm'}
          </button>
          <button type="button" onClick={onCancel} disabled={status === 'saving'}
            className="h-9 flex-1 rounded-lg border border-line text-xs font-semibold text-muted hover:text-fg disabled:opacity-60 cursor-pointer">
            Cancel
          </button>
        </div>
      ) : (
        <p className={cn('mt-2 text-xs font-medium', status === 'saved' ? 'text-brand' : 'text-muted')}>
          {status === 'saved' ? 'Saved to your expenses' : 'Cancelled, nothing was saved'}
        </p>
      )}
    </div>
  );
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Msg[]>(GREETING);
  const [sending, setSending] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const { reload } = useExpenses();

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [open, messages, sending]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || sending) return;
    // Recent turns (without the greeting) so follow-ups like "yes, add it" make sense.
    const history: ChatTurn[] = messages.slice(1).slice(-MAX_HISTORY).map(({ role, content }) => ({ role, content }));
    setMessages((m) => [...m, { role: 'user', content: message }]);
    setInput('');
    setSending(true);
    try {
      const { reply, pendingExpense } = await sendChatMessage(message, history);
      setMessages((m) => [...m, {
        role: 'assistant',
        content: reply || 'I don’t have an answer for that yet.',
        ...(pendingExpense ? { draft: { expense: pendingExpense, status: 'pending' as const } } : {}),
      }]);
    } catch (err) {
      console.error('[chat] error', err);
      // e.g. the 429 "sending messages too fast" body from the rate limiter
      const serverMsg = (err as { response?: { data?: { response?: string } } })?.response?.data?.response;
      setMessages((m) => [...m, { role: 'assistant', content: serverMsg || 'Sorry, something went wrong. Please try again in a moment.' }]);
    } finally {
      setSending(false);
    }
  };

  const setDraftStatus = (index: number, status: DraftStatus) =>
    setMessages((m) => m.map((msg, i) => (i === index && msg.draft ? { ...msg, draft: { ...msg.draft, status } } : msg)));

  /** The only place a chat-drafted expense gets saved: the normal create endpoint, after the user taps Confirm. */
  const confirmDraft = async (index: number) => {
    const draft = messages[index]?.draft;
    if (!draft || draft.status !== 'pending') return;
    setDraftStatus(index, 'saving');
    try {
      await createExpense(draft.expense);
      setDraftStatus(index, 'saved');
      toast.success('Expense added');
      await reload();
    } catch (err) {
      console.error('[chat] save draft failed', err);
      setDraftStatus(index, 'pending');
      toast.error(getApiMessage(err, 'Couldn’t save that expense. Please try again.'));
    }
  };

  const onSubmit = (e: FormEvent) => { e.preventDefault(); send(input); };

  return (
    <>
      {!open && (
        <button
          aria-label="Open assistant" onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-40 grid h-14 w-14 place-items-center rounded-full bg-brand text-brand-fg shadow-lg shadow-brand/30 transition-transform hover:scale-105 cursor-pointer"
        >
          <MessageCircle className="h-6 w-6" />
        </button>
      )}

      {open && (
        <section
          role="dialog" aria-label="Assistant"
          className="anim-pop fixed bottom-4 right-4 z-40 flex h-[min(560px,calc(100vh-2rem))] w-[min(calc(100vw-2rem),380px)] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
        >
          <header className="flex items-center justify-between border-b border-line px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-soft text-brand"><Sparkles className="h-4 w-4" /></span>
              <div>
                <p className="text-sm font-semibold leading-tight">Ledgerly Assistant</p>
                <p className="text-xs text-muted">Look up, summarize & log expenses</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close assistant"
              className="rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-fg cursor-pointer"><X className="h-5 w-5" /></button>
          </header>

          <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((m, i) => (
              <div key={i} className={cn('flex gap-2', m.role === 'user' && 'justify-end')}>
                {m.role === 'assistant' && (
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-surface-2 text-muted"><Bot className="h-4 w-4" /></span>
                )}
                <div className={cn('max-w-[82%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm leading-relaxed',
                  m.role === 'user' ? 'rounded-br-md bg-brand text-brand-fg' : 'rounded-bl-md bg-surface-2')}>
                  {m.content}
                  {m.draft && (
                    <DraftCard draft={m.draft} onConfirm={() => confirmDraft(i)} onCancel={() => setDraftStatus(i, 'cancelled')} />
                  )}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex items-center gap-2" aria-live="polite" aria-label="Assistant is typing">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-surface-2 text-muted"><Bot className="h-4 w-4" /></span>
                <div className="flex gap-1 rounded-2xl rounded-bl-md bg-surface-2 px-3.5 py-3">
                  {[0, 150, 300].map((d) => (
                    <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${d}ms` }} />
                  ))}
                </div>
              </div>
            )}
            {messages.length === 1 && !sending && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => send(s)}
                    className="rounded-full border border-line px-3 py-1.5 text-xs text-muted transition-colors hover:border-brand hover:text-brand cursor-pointer">{s}</button>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={onSubmit} className="flex items-center gap-2 border-t border-line p-3">
            <input
              value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask or log an expense…" aria-label="Message"
              className="h-10 flex-1 rounded-lg border border-line bg-surface px-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
            <button type="submit" disabled={!input.trim() || sending} aria-label="Send"
              className="grid h-10 w-10 place-items-center rounded-lg bg-brand text-brand-fg transition-colors hover:bg-brand-hover disabled:opacity-50 cursor-pointer">
              <SendHorizontal className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
