import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Ban, Flag, MessageCircle, Send } from 'lucide-react';
import { Button, Card, ConfirmDialog, Select, Sheet } from '@/shared/ui';
import { Loading } from '@/shared/PageLoader';
import { getApiMessage, getStatus } from '@/shared/errors';
import { cn } from '@/shared/utils';
import {
  blockPerson, CHAT_POLL_MS, getChat, getConversations, markChatRead, REPORT_REASONS, reportMessage, sendMessage,
  type ConversationRow, type Message, type ReportReason,
} from './socialService';
import { mergeMessages, settleArrived, type Outgoing } from './outbox';
import { handle, messageTime } from './usernames';
import { UserAvatar } from './Avatar';
import { SharedPostCard } from './SharedPostCard';
import { useUnread } from './useUnread';

const MAX_LENGTH = 1000;

/** Your chats, newest first, with the latest one asked for every so often while the tab is visible. */
function useConversations(active?: string) {
  const [rows, setRows] = useState<ConversationRow[] | null>(null);
  useEffect(() => {
    let live = true;
    const load = () => getConversations().then((r) => live && setRows(r)).catch(() => live && setRows((x) => x ?? []));
    load();
    const t = window.setInterval(() => { if (document.visibilityState === 'visible') load(); }, CHAT_POLL_MS * 4);
    return () => { live = false; window.clearInterval(t); };
  }, [active]);
  return rows;
}

function NoChats() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand"><MessageCircle className="h-7 w-7" aria-hidden /></span>
      <h2 className="text-lg font-semibold">No messages yet</h2>
      <p className="max-w-xs text-sm text-muted">Chat with friends and send each other deals you find. Only friends can message you.</p>
      <Link to="/friends" className="inline-flex min-h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-brand-fg hover:opacity-90">Find friends</Link>
    </div>
  );
}

function ConversationList({ rows, active }: { rows: ConversationRow[] | null; active?: string }) {
  if (rows === null) return <Loading label="Loading your chats" className="h-48" />;
  if (rows.length === 0) return <NoChats />;
  return (
    <ul className="divide-y divide-line">
      {rows.map((r) => (
        <li key={r.username}>
          <Link to={`/messages/${r.username}`} aria-current={active === r.username ? 'page' : undefined}
            className={cn('flex items-center gap-3 px-4 py-3 hover:bg-surface-2', active === r.username && 'bg-surface-2')}>
            <UserAvatar username={r.username} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className={cn('truncate', r.unread > 0 ? 'font-bold' : 'font-semibold')}>{handle(r.username)}</p>
                <span className="shrink-0 text-xs text-muted">{messageTime(r.lastMessageAt)}</span>
              </div>
              <p className={cn('truncate text-sm', r.unread > 0 ? 'font-semibold text-fg' : 'text-muted')}>{r.lastFromMe ? 'You: ' : ''}{r.preview}</p>
            </div>
            {r.unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-brand-fg">{r.unread}<span className="sr-only"> unread</span></span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ReportSheet({ message, onClose }: { message: Message | null; onClose: () => void }) {
  const [reason, setReason] = useState<ReportReason>('SPAM');
  const [sending, setSending] = useState(false);
  useEffect(() => setReason('SPAM'), [message]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!message) return;
    setSending(true);
    try {
      await reportMessage(message.id, reason);
      toast.success('Thanks, we’ll take a look.');
      onClose();
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t send that report.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <Sheet open={!!message} onClose={onClose} title="Report this message" description={message?.body ?? 'A shared deal'}>
      <form onSubmit={submit} className="space-y-4">
        <Select label="What’s wrong with it?" value={reason} onChange={(v) => setReason(v as ReportReason)} options={REPORT_REASONS} />
        <p className="text-sm text-muted">The sender isn’t told who reported it. To stop hearing from them, block them too.</p>
        <Button type="submit" className="w-full" loading={sending}>Send report</Button>
      </form>
    </Sheet>
  );
}

/** Your message while it's on its way: there at once, with its own small sign of what's happening to it. */
function OutgoingMessage({ message, onRetry, onRemove }: { message: Outgoing; onRetry: () => void; onRemove: () => void }) {
  const failed = message.error !== null;
  return (
    <div className="flex flex-col items-end gap-1">
      <div className={cn('max-w-[80%] rounded-2xl px-3.5 py-2', failed ? 'border border-danger bg-surface text-fg' : 'bg-brand text-brand-fg')}>
        <p className="whitespace-pre-wrap break-words text-[15px]">{message.body}</p>
        {!failed && <p className="flex h-4 items-center gap-2 text-[11px] text-brand-fg/80">Sending <span className="loader-track loader-track-small" aria-hidden /></p>}
      </div>
      {failed && (
        <p role="alert" className="max-w-[80%] text-right text-xs text-danger">
          Not sent. {message.error}{' '}
          <button onClick={onRetry} className="min-h-8 px-1 font-semibold underline underline-offset-2 cursor-pointer">Try again</button>
          <button onClick={onRemove} className="min-h-8 px-1 font-semibold underline underline-offset-2 cursor-pointer">Remove</button>
        </p>
      )}
    </div>
  );
}

function ChatView({ username }: { username: string }) {
  const navigate = useNavigate();
  const { refresh: refreshBadge } = useUnread();
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [canMessage, setCanMessage] = useState(true);
  const [hasOlder, setHasOlder] = useState(false);
  const [draft, setDraft] = useState('');
  const [outgoing, setOutgoing] = useState<Outgoing[]>([]);
  const [findingOlder, setFindingOlder] = useState(false);
  const [reporting, setReporting] = useState<Message | null>(null);
  const [blockOpen, setBlockOpen] = useState(false);
  const [missing, setMissing] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const lastId = useRef(0);
  const nextKey = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  // Only messages that are really on screen count as read: the tab is visible and this chat isn't hidden.
  const readUpTo = useRef(0);
  const markReadIfSeen = useCallback(() => {
    const shown = document.visibilityState === 'visible' && bottom.current?.offsetParent != null;
    if (!shown || lastId.current <= readUpTo.current) return;
    readUpTo.current = lastId.current;
    markChatRead(username, lastId.current).then(refreshBadge).catch(() => {});
  }, [username, refreshBadge]);
  useEffect(() => {
    document.addEventListener('visibilitychange', markReadIfSeen);
    return () => document.removeEventListener('visibilitychange', markReadIfSeen);
  }, [markReadIfSeen]);

  const known = useRef(new Set<number>());
  // Only the message list scrolls, never the page around it.
  const showLatest = () => window.setTimeout(() => { const list = bottom.current?.parentElement; if (list) list.scrollTop = list.scrollHeight; }, 0);

  const addNewer = useCallback((incoming: Message[]) => {
    const arrived = incoming.filter((x) => !known.current.has(x.id));
    if (incoming.length > 0) lastId.current = Math.max(lastId.current, ...incoming.map((x) => x.id));
    if (arrived.length === 0) return;
    arrived.forEach((x) => known.current.add(x.id));
    setMessages((m) => mergeMessages(m ?? [], arrived));
    setOutgoing((o) => settleArrived(o, arrived));
    markReadIfSeen();
    showLatest();
  }, [markReadIfSeen]);

  // First load, then ask for anything newer every few seconds while the tab is visible.
  useEffect(() => {
    lastId.current = 0;
    readUpTo.current = 0;
    known.current = new Set();
    setMessages(null);
    setMissing(false);
    const c = new AbortController();
    getChat(username, {}, c.signal).then((chat) => {
      setMessages([]);
      setCanMessage(chat.canMessage);
      setHasOlder(chat.hasOlder);
      addNewer(chat.messages);
    }).catch((err) => { if (getStatus(err) === 404) setMissing(true); });
    const t = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      getChat(username, { after: lastId.current }, c.signal).then((chat) => { setCanMessage(chat.canMessage); addNewer(chat.messages); }).catch(() => {});
    }, CHAT_POLL_MS);
    return () => { c.abort(); window.clearInterval(t); };
  }, [username, addNewer]);

  const loadOlder = async () => {
    const first = messages?.[0]?.id;
    if (!first) return;
    setFindingOlder(true);
    try {
      const chat = await getChat(username, { before: first });
      chat.messages.forEach((x) => known.current.add(x.id));
      setMessages((m) => [...chat.messages, ...(m ?? [])]);
      setHasOlder(chat.hasOlder);
    } catch (err) {
      toast.error(getApiMessage(err));
    } finally {
      setFindingOlder(false);
    }
  };

  /** One at a time, so several quick messages arrive in the order they were written. */
  const deliver = ({ key, body }: Outgoing) => {
    queue.current = queue.current.then(async () => {
      try {
        const sent = await sendMessage(username, body);
        setOutgoing((o) => o.filter((x) => x.key !== key));
        // lastId stays where it was, so the next look still finds what your friend wrote in the meantime.
        if (!known.current.has(sent.id)) {
          known.current.add(sent.id);
          setMessages((m) => mergeMessages(m ?? [], [sent]));
          showLatest();
        }
      } catch (err) {
        setOutgoing((o) => o.map((x) => (x.key === key ? { ...x, error: getApiMessage(err, 'Please try again.') } : x)));
        showLatest();
      }
    });
  };

  const send = (e: FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body) return;
    const message = { key: ++nextKey.current, body, error: null };
    setOutgoing((o) => [...o, message]);
    setDraft('');
    showLatest();
    deliver(message);
  };

  const retry = (message: Outgoing) => {
    setOutgoing((o) => o.map((x) => (x.key === message.key ? { ...x, error: null } : x)));
    deliver(message);
  };

  const block = async () => {
    setBlockOpen(false);
    try {
      await blockPerson(username);
      toast.success(`Blocked ${handle(username)}`);
      navigate('/messages', { replace: true });
    } catch (err) {
      toast.error(getApiMessage(err));
    }
  };

  if (missing) return <p className="p-6 text-sm text-muted">This chat isn’t available.</p>;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <Link to="/messages" aria-label="Back to messages" className="grid h-9 w-9 place-items-center rounded-md text-muted hover:bg-surface-2 md:hidden"><ArrowLeft className="h-5 w-5" /></Link>
        <Link to={`/people/${encodeURIComponent(username)}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-md hover:opacity-80">
          <UserAvatar username={username} className="h-9 w-9" />
          <p className="truncate font-semibold">{handle(username)}</p>
        </Link>
        <Button size="sm" variant="ghost" onClick={() => setBlockOpen(true)} aria-label={`Block ${handle(username)}`} title="Block"><Ban className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Block</span></Button>
      </header>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-4" aria-live="polite">
        {messages === null && <Loading label="Loading this chat" className="h-full" />}
        {findingOlder && <Loading label="Finding earlier messages" className="min-h-9" />}
        {hasOlder && !findingOlder && <div className="text-center"><Button size="sm" variant="secondary" onClick={loadOlder}>Load earlier messages</Button></div>}
        {messages?.length === 0 && outgoing.length === 0 && <p className="text-center text-sm text-muted">Say hi to {handle(username)}.</p>}
        {messages?.map((m) => (
          <div key={m.id} className={cn('group flex items-end gap-1', m.mine ? 'justify-end' : 'justify-start')}>
            <div className={cn('max-w-[80%] space-y-2 rounded-2xl px-3.5 py-2', m.mine ? 'bg-brand text-brand-fg' : 'bg-surface-2 text-fg')}>
              {m.sharedPost && <SharedPostCard post={m.sharedPost} />}
              {m.body && <p className="whitespace-pre-wrap break-words text-[15px]">{m.body}</p>}
              <p className={cn('text-[11px]', m.mine ? 'text-brand-fg/80' : 'text-muted')}>{messageTime(m.createdAt)}</p>
            </div>
            {!m.mine && (
              <button onClick={() => setReporting(m)} aria-label="Report this message" title="Report"
                className="grid h-8 w-8 place-items-center rounded-md text-muted opacity-60 hover:bg-surface-2 hover:text-fg group-hover:opacity-100 focus:opacity-100 cursor-pointer">
                <Flag className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
        {outgoing.map((m) => (
          <OutgoingMessage key={m.key} message={m} onRetry={() => retry(m)} onRemove={() => setOutgoing((o) => o.filter((x) => x.key !== m.key))} />
        ))}
        <div ref={bottom} />
      </div>

      {canMessage ? (
        <form onSubmit={send} className="flex items-end gap-2 border-t border-line p-3">
          <label className="sr-only" htmlFor="chat-input">Message {handle(username)}</label>
          <textarea id="chat-input" rows={1} maxLength={MAX_LENGTH} value={draft} placeholder={`Message ${handle(username)}`}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
            className="max-h-40 min-h-11 flex-1 resize-none rounded-md border border-line bg-surface px-3 py-2.5 text-base text-fg focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/40 sm:text-sm" />
          <Button type="submit" disabled={!draft.trim()} aria-label="Send"><Send className="h-4 w-4" aria-hidden /></Button>
        </form>
      ) : (
        <p className="border-t border-line p-4 text-center text-sm text-muted">You’re not friends with {handle(username)} anymore, so you can’t send messages.</p>
      )}

      <ReportSheet message={reporting} onClose={() => setReporting(null)} />
      <ConfirmDialog open={blockOpen} title={`Block ${handle(username)}?`} confirmLabel="Block" onConfirm={block} onCancel={() => setBlockOpen(false)}
        message="They won’t be able to find you, add you or message you, and you’ll stop being friends. They aren’t told." />
    </div>
  );
}

const WIDE = '(min-width: 768px)';

export default function MessagesPage() {
  const { username } = useParams();
  const navigate = useNavigate();
  const rows = useConversations(username);

  // On a wide screen, open the newest chat instead of an empty half page. On a phone the list comes first.
  useEffect(() => {
    if (!username && rows && rows.length > 0 && window.matchMedia(WIDE).matches) {
      navigate(`/messages/${rows[0].username}`, { replace: true });
    }
  }, [username, rows, navigate]);

  return (
    <div className="mx-auto flex h-[calc(100dvh-9rem)] min-h-[28rem] max-w-5xl flex-col gap-4 sm:h-[calc(100dvh-11rem)]">
      <div className={cn(username && 'hidden md:block')}>
        <h1 className="text-3xl font-extrabold tracking-tight">Messages</h1>
        <p className="mt-1 text-sm text-muted">Chat with friends and share deals. Only friends can message you.</p>
      </div>
      <Card className="grid min-h-0 flex-1 overflow-hidden md:grid-cols-[320px_1fr]">
        <div className={cn('min-h-0 overflow-y-auto border-line md:border-r', username && 'hidden md:block')}>
          <ConversationList rows={rows} active={username} />
        </div>
        <div className={cn('min-h-0', !username && 'hidden md:block')}>
          {username ? <ChatView key={username} username={username} />
            : rows?.length === 0 ? <NoChats /> : <div className="grid h-full place-items-center p-6 text-sm text-muted">Pick a chat.</div>}
        </div>
      </Card>
    </div>
  );
}
