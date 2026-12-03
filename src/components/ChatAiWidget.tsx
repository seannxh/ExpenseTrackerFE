import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, MessageCircle, SendHorizontal, Sparkles, X } from 'lucide-react';
import { sendChatMessage } from '../services/chatAiService';
import { cn } from '../lib/utils';

type Msg = { role: 'user' | 'assistant'; content: string };

const GREETING: Msg[] = [{ role: 'assistant', content: 'Hi! Ask me anything about your spending or how to use the app.' }];
const SUGGESTIONS = ['How can I spend less on food?', 'Give me a simple budgeting tip', 'What is the 50/30/20 rule?'];

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Msg[]>(GREETING);
  const [sending, setSending] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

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
    setMessages((m) => [...m, { role: 'user', content: message }]);
    setInput('');
    setSending(true);
    try {
      const { reply } = await sendChatMessage(message);
      setMessages((m) => [...m, { role: 'assistant', content: reply || 'I don’t have an answer for that yet.' }]);
    } catch (err) {
      console.error('[chat] error', err);
      setMessages((m) => [...m, { role: 'assistant', content: 'Sorry, something went wrong. Please try again in a moment.' }]);
    } finally {
      setSending(false);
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
                <p className="text-xs text-muted">Ask about budgeting & spending</p>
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
              value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask a question…" aria-label="Message"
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
