import { useEffect, useRef, useState } from 'react';
import { ArrowBigDown, ArrowBigUp, Ban, Bookmark, ExternalLink, Flag, MapPin, MessageCircle, MoreHorizontal, Send, Share2, Store, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { categoryMeta, cn, familyColor, formatMoney } from '@/shared/utils';
import ShareSheet from '@/features/social/ShareSheet';
import { getApiMessage } from '@/shared/errors';
import { saveDeal, voteDeal, type Deal, type Target } from './dealService';
import { DealPhoto, DealVideo } from './DealMedia';
import Replies from './Replies';
import { nextVote, optimisticScore, safeLink, timeAgo } from './time';

type Props = {
  deal: Deal;
  onChange: (deal: Deal) => void;
  onReport: (target: Target) => void;
  onBlock: (target: Target) => void;
  onDelete: (deal: Deal) => void;
  replyReloadKey?: number;
};

const action = 'inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full px-2.5 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-fg cursor-pointer disabled:cursor-not-allowed disabled:opacity-60';

/** One deal, laid out like a post on X: who and when, the deal, then a row of actions. */
export default function DealCard({ deal, onChange, onReport, onBlock, onDelete, replyReloadKey }: Props) {
  const [menu, setMenu] = useState(false);
  const [showReplies, setShowReplies] = useState(false);
  const [voting, setVoting] = useState(false);
  const [sending, setSending] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const meta = categoryMeta(deal.category);
  const Icon = meta.icon;
  const link = safeLink(deal.url);
  const reviewing = deal.status !== 'VISIBLE';

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenu(false); };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [menu]);

  // Votes show at once. Taps made while one is still saving are kept, and only the last one is sent next.
  const queued = useRef<-1 | 0 | 1 | null>(null);
  const vote = async (pressed: -1 | 1) => {
    if (deal.mine) return;
    const to = nextVote(deal.myVote, pressed);
    const before = deal;
    onChange({ ...deal, myVote: to, score: optimisticScore(deal.score, deal.myVote, to) });
    if (voting) { queued.current = to; return; }
    setVoting(true);
    let target = to;
    try {
      for (;;) {
        const saved = await voteDeal(deal.id, target);
        const next = queued.current;
        queued.current = null;
        if (next === null || next === target) { onChange(saved); break; }
        target = next;
      }
    } catch (err) {
      queued.current = null;
      onChange(before);
      toast.error(getApiMessage(err, 'Couldn’t save your vote.'));
    } finally {
      setVoting(false);
    }
  };

  const toggleSave = async () => {
    const before = deal;
    onChange({ ...deal, saved: !deal.saved });
    try {
      onChange(await saveDeal(deal.id, !before.saved));
    } catch (err) {
      onChange(before);
      toast.error(getApiMessage(err, 'Couldn’t save that deal.'));
    }
  };

  const share = async () => {
    const text = `${deal.title} at ${deal.store}${deal.price != null ? ` for ${formatMoney(deal.price)}` : ''}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: deal.title, text, ...(link ? { url: link } : {}) });
      } else {
        await navigator.clipboard.writeText(link ? `${text} ${link}` : text);
        toast.success('Copied the deal');
      }
    } catch {
      /* the person closed the share sheet */
    }
  };

  return (
    <article className="flex gap-3 border-b border-line px-1 py-4 sm:px-2" aria-label={`${deal.title} by @${deal.authorUsername}`}>
      <div aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-bold text-brand">
        {deal.authorUsername.slice(0, 1).toUpperCase()}
      </div>

      <div className="min-w-0 flex-1">
        <header className="flex items-center gap-1.5 text-[15px]">
          <span className="truncate font-semibold">@{deal.authorUsername}</span>
          <span className="text-muted" aria-hidden>·</span>
          <time dateTime={deal.createdAt} title={new Date(deal.createdAt).toLocaleString()} className="shrink-0 text-muted">{timeAgo(deal.createdAt)}</time>
          <span className="ml-1 inline-flex min-w-0 items-center gap-1 truncate rounded-full bg-surface-2 px-2 py-0.5 text-xs font-medium">
            <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: familyColor(meta.family) }} aria-hidden />{deal.category}
          </span>
          <div ref={menuRef} className="relative ml-auto">
            <button onClick={() => setMenu((m) => !m)} aria-label="More options" aria-expanded={menu} aria-haspopup="menu" className={action}>
              <MoreHorizontal className="h-[18px] w-[18px]" />
            </button>
            {menu && (
              <div role="menu" className="anim-pop absolute right-0 z-10 mt-1 w-52 overflow-hidden rounded-lg border border-line bg-surface py-1 shadow-xl">
                {deal.mine ? (
                  <MenuItem icon={Trash2} danger onClick={() => { setMenu(false); onDelete(deal); }}>Delete deal</MenuItem>
                ) : (
                  <>
                    <MenuItem icon={Flag} onClick={() => { setMenu(false); onReport({ kind: 'post', id: deal.id, authorName: `@${deal.authorUsername}` }); }}>Report deal</MenuItem>
                    <MenuItem icon={Ban} danger onClick={() => { setMenu(false); onBlock({ kind: 'post', id: deal.id, authorName: `@${deal.authorUsername}` }); }}>Block @{deal.authorUsername}</MenuItem>
                  </>
                )}
              </div>
            )}
          </div>
        </header>

        {reviewing && <p className="mt-1 text-xs font-medium text-warn">Under review. Only you can see this deal right now.</p>}

        <h3 className="mt-1 text-pretty text-[17px] font-semibold leading-snug">{deal.title}</h3>
        {deal.body && <p className="mt-1 whitespace-pre-line text-pretty text-[15px] leading-relaxed">{deal.body}</p>}

        {deal.videoUrl && <div className="mt-3"><DealVideo url={deal.videoUrl} title={deal.title} /></div>}
        {deal.hasImage && <DealPhoto id={deal.id} alt={deal.title} className="mt-3 max-h-[520px]" />}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-line bg-surface-2 px-3 py-2.5 text-sm">
          {deal.price != null && <span className="text-lg font-bold text-brand">{formatMoney(deal.price)}</span>}
          <span className="inline-flex items-center gap-1.5"><Store className="h-4 w-4 text-muted" aria-hidden />{deal.store}</span>
          <span className="text-muted">{deal.channel === 'ONLINE' ? 'Online' : 'In store'}</span>
          {deal.city && <span className="inline-flex items-center gap-1 text-muted"><MapPin className="h-3.5 w-3.5" aria-hidden />{deal.city}</span>}
          {deal.expiresOn && <span className="text-muted">Ends {new Date(`${deal.expiresOn}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>}
          {link && (
            <a href={link} target="_blank" rel="noopener noreferrer nofollow ugc" className="ml-auto inline-flex items-center gap-1 font-semibold text-brand hover:underline">
              View deal <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            </a>
          )}
        </div>

        <footer className="-ml-2.5 mt-2 flex items-center gap-1">
          <div className="flex items-center rounded-full">
            <button onClick={() => vote(1)} disabled={deal.mine || reviewing} aria-pressed={deal.myVote === 1} aria-label="Upvote"
              title={deal.mine ? 'You can’t vote on your own deal' : 'Upvote'} className={cn(action, deal.myVote === 1 && 'text-brand')}>
              <ArrowBigUp className={cn('h-5 w-5', deal.myVote === 1 && 'fill-current')} />
            </button>
            <span className={cn('min-w-6 text-center text-sm font-semibold tabular-nums', deal.myVote === 1 && 'text-brand', deal.myVote === -1 && 'text-danger')} aria-label={`Score ${deal.score}`}>{deal.score}</span>
            <button onClick={() => vote(-1)} disabled={deal.mine || reviewing} aria-pressed={deal.myVote === -1} aria-label="Downvote"
              title={deal.mine ? 'You can’t vote on your own deal' : 'Downvote'} className={cn(action, deal.myVote === -1 && 'text-danger')}>
              <ArrowBigDown className={cn('h-5 w-5', deal.myVote === -1 && 'fill-current')} />
            </button>
          </div>
          <button onClick={() => setShowReplies((v) => !v)} aria-expanded={showReplies} className={cn(action, 'ml-2')} aria-label={`Replies, ${deal.commentCount}`}>
            <MessageCircle className="h-[18px] w-[18px]" /><span className="tabular-nums">{deal.commentCount}</span>
          </button>
          <button onClick={toggleSave} disabled={reviewing} aria-pressed={deal.saved} className={cn(action, 'ml-auto', deal.saved && 'text-brand')} aria-label={deal.saved ? 'Unsave deal' : 'Save deal'} title={deal.saved ? 'Saved' : 'Save'}>
            <Bookmark className={cn('h-[18px] w-[18px]', deal.saved && 'fill-current')} />
          </button>
          <button onClick={() => setSending(true)} disabled={reviewing} className={action} aria-label="Send to a friend" title="Send to a friend"><Send className="h-[18px] w-[18px]" /><span className="hidden sm:inline">Send</span></button>
          <button onClick={share} className={action} aria-label="Share deal"><Share2 className="h-[18px] w-[18px]" /><span className="hidden sm:inline">Share</span></button>
        </footer>
        <ShareSheet postId={deal.id} postTitle={deal.title} open={sending} onClose={() => setSending(false)} />
        {showReplies && (
          <Replies postId={deal.id} canReply={!reviewing} reloadKey={replyReloadKey}
            onCount={(d) => onChange({ ...deal, commentCount: Math.max(0, deal.commentCount + d) })}
            onReport={(r) => onReport({ kind: 'reply', id: r.id, authorName: `@${r.authorUsername}` })}
            onBlock={(r) => onBlock({ kind: 'reply', id: r.id, authorName: `@${r.authorUsername}` })} />
        )}
      </div>
    </article>
  );
}

function MenuItem({ icon: Icon, danger, onClick, children }: { icon: typeof Flag; danger?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button role="menuitem" onClick={onClick} className={cn('flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-sm hover:bg-surface-2 cursor-pointer', danger ? 'text-danger' : 'text-fg')}>
      <Icon className="h-4 w-4" aria-hidden />{children}
    </button>
  );
}
