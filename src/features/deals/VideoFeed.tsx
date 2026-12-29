import { useCallback, useEffect, useRef, useState } from 'react';
import { Ban, Bookmark, Flag, Heart, Loader2, MessageCircle, Send, Share2, Store, X } from 'lucide-react';
import ShareSheet from '@/features/social/ShareSheet';
import { toast } from 'sonner';
import { Sheet } from '@/shared/ui';
import { cn, formatMoney } from '@/shared/utils';
import { getApiMessage } from '@/shared/errors';
import { getDeals, saveDeal, voteDeal, type Deal, type Target } from './dealService';
import { DealVideo } from './DealMedia';
import Replies from './Replies';
import { safeLink } from './time';

type Props = {
  onClose: () => void;
  onReport: (t: Target) => void;
  onBlock: (t: Target) => void;
  /** Bumped by the parent after a block so the feed reloads without that person. */
  reloadKey: number;
};

/** Full-screen video deals you swipe through, one at a time, with like, reply, save and share down the side. */
export default function VideoFeed({ onClose, onReport, onBlock, reloadKey }: Props) {
  const [deals, setDeals] = useState<Deal[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [last, setLast] = useState(true);
  const loadingMore = useRef(false);
  const [replyingTo, setReplyingTo] = useState<Deal | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDeals(null);
    getDeals('new', '', '', true)
      .then((r) => { setDeals(r.content); setCursor(r.nextCursor); setLast(r.last || !r.nextCursor); })
      .catch((err) => { toast.error(getApiMessage(err, 'Couldn’t load videos.')); setDeals([]); });
  }, [reloadKey]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && !replyingTo && onClose();
    window.addEventListener('keydown', esc);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = ''; };
  }, [onClose, replyingTo]);

  const replace = (d: Deal) => setDeals((x) => x?.map((y) => (y.id === d.id ? d : y)) ?? null);

  const onScroll = useCallback(async () => {
    const el = scroller.current;
    if (!el || last || !deals || !cursor || loadingMore.current) return;
    // Fetch the next few clips while two screens are still left, so swiping never waits.
    if (el.scrollTop + el.clientHeight * 3 >= el.scrollHeight) {
      loadingMore.current = true;
      try {
        const r = await getDeals('new', '', cursor, true);
        setDeals((x) => [...(x ?? []), ...r.content.filter((n) => !(x ?? []).some((o) => o.id === n.id))]);
        setCursor(r.nextCursor);
        setLast(r.last || !r.nextCursor);
      } catch {
        /* try again on the next scroll */
      } finally {
        loadingMore.current = false;
      }
    }
  }, [deals, last, cursor]);

  return (
    <div className="fixed inset-0 z-50 bg-black text-white" role="dialog" aria-modal="true" aria-label="Video deals">
      <button onClick={onClose} aria-label="Close videos" className="absolute right-3 top-3 z-20 grid h-11 w-11 place-items-center rounded-full bg-black/50 hover:bg-black/70 cursor-pointer">
        <X className="h-6 w-6" />
      </button>
      {deals === null ? (
        <div className="grid h-full place-items-center"><Loader2 className="h-8 w-8 animate-spin" aria-label="Loading videos" /></div>
      ) : deals.length === 0 ? (
        <div className="grid h-full place-items-center px-6 text-center">
          <div>
            <p className="text-lg font-semibold">No video deals yet</p>
            <p className="mt-1 text-white/70">Share a deal with a YouTube, TikTok or Instagram link and it shows up here.</p>
          </div>
        </div>
      ) : (
        <div ref={scroller} onScroll={onScroll} className="h-full snap-y snap-mandatory overflow-y-scroll overscroll-contain">
          {deals.map((d) => (
            <Slide key={d.id} deal={d} onChange={replace} onReplies={() => setReplyingTo(d)} onReport={onReport} onBlock={onBlock} />
          ))}
        </div>
      )}
      <Sheet open={!!replyingTo} onClose={() => setReplyingTo(null)} title="Replies" description={replyingTo?.title}>
        {replyingTo && (
          <Replies postId={replyingTo.id} canReply reloadKey={reloadKey}
            onCount={(n) => replace({ ...replyingTo, commentCount: Math.max(0, replyingTo.commentCount + n) })}
            onReport={(r) => onReport({ kind: 'reply', id: r.id, authorName: `@${r.authorUsername}` })}
            onBlock={(r) => onBlock({ kind: 'reply', id: r.id, authorName: `@${r.authorUsername}` })} />
        )}
      </Sheet>
    </div>
  );
}

function Slide({ deal, onChange, onReplies, onReport, onBlock }: {
  deal: Deal; onChange: (d: Deal) => void; onReplies: () => void; onReport: (t: Target) => void; onBlock: (t: Target) => void;
}) {
  const [more, setMore] = useState(false);
  const [sending, setSending] = useState(false);
  const liked = deal.myVote === 1;
  const link = safeLink(deal.url);

  const like = async () => {
    if (deal.mine) { toast.message('You can’t like your own deal.'); return; }
    const to = liked ? 0 : 1;
    const before = deal;
    onChange({ ...deal, myVote: to, score: deal.score - deal.myVote + to });
    try { onChange(await voteDeal(deal.id, to)); } catch (err) { onChange(before); toast.error(getApiMessage(err, 'Couldn’t save your like.')); }
  };
  const save = async () => {
    const before = deal;
    onChange({ ...deal, saved: !deal.saved });
    try { onChange(await saveDeal(deal.id, !before.saved)); } catch (err) { onChange(before); toast.error(getApiMessage(err, 'Couldn’t save that deal.')); }
  };
  const share = async () => {
    const text = `${deal.title} at ${deal.store}`;
    try {
      if (navigator.share) await navigator.share({ title: deal.title, text, url: deal.videoUrl ?? undefined });
      else { await navigator.clipboard.writeText(`${text} ${deal.videoUrl ?? ''}`.trim()); toast.success('Copied the deal'); }
    } catch { /* closed */ }
  };

  const side = 'flex flex-col items-center gap-1 text-xs font-semibold cursor-pointer';
  const bubble = 'grid h-12 w-12 place-items-center rounded-full bg-white/15 backdrop-blur hover:bg-white/25';

  return (
    <section className="relative flex h-full snap-start snap-always items-center justify-center" aria-label={deal.title}>
      <div className="text-fg"><ShareSheet postId={deal.id} postTitle={deal.title} open={sending} onClose={() => setSending(false)} /></div>
      <div className="h-full w-full max-w-[460px] py-14">
        <DealVideo url={deal.videoUrl!} title={deal.title} fill />
      </div>

      <div className="absolute bottom-24 right-3 z-10 flex flex-col gap-5 sm:right-[calc(50%-290px)]">
        <button onClick={like} aria-pressed={liked} aria-label={liked ? 'Unlike' : 'Like'} className={side}>
          <span className={bubble}><Heart className={cn('h-6 w-6', liked && 'fill-[var(--brand)] text-[var(--brand)]')} /></span>{deal.score}
        </button>
        <button onClick={onReplies} aria-label={`Replies, ${deal.commentCount}`} className={side}>
          <span className={bubble}><MessageCircle className="h-6 w-6" /></span>{deal.commentCount}
        </button>
        <button onClick={save} aria-pressed={deal.saved} aria-label={deal.saved ? 'Unsave' : 'Save'} className={side}>
          <span className={bubble}><Bookmark className={cn('h-6 w-6', deal.saved && 'fill-[var(--brand)] text-[var(--brand)]')} /></span>{deal.saved ? 'Saved' : 'Save'}
        </button>
        <button onClick={() => setSending(true)} aria-label="Send to a friend" className={side}><span className={bubble}><Send className="h-6 w-6" /></span>Send</button>
        <button onClick={share} aria-label="Share" className={side}><span className={bubble}><Share2 className="h-6 w-6" /></span>Share</button>
        {!deal.mine && (
          <div className="relative">
            <button onClick={() => setMore((m) => !m)} aria-expanded={more} aria-label="Report or block" className={side}><span className={bubble}><Flag className="h-5 w-5" /></span>More</button>
            {more && (
              <div role="menu" className="absolute bottom-0 right-14 w-48 overflow-hidden rounded-lg bg-white py-1 text-sm text-[#2b1d13] shadow-xl">
                <button role="menuitem" onClick={() => { setMore(false); onReport({ kind: 'post', id: deal.id, authorName: `@${deal.authorUsername}` }); }} className="flex w-full items-center gap-2 px-3 py-2.5 text-left hover:bg-black/5 cursor-pointer"><Flag className="h-4 w-4" />Report deal</button>
                <button role="menuitem" onClick={() => { setMore(false); onBlock({ kind: 'post', id: deal.id, authorName: `@${deal.authorUsername}` }); }} className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-[#b8321c] hover:bg-black/5 cursor-pointer"><Ban className="h-4 w-4" />Block @{deal.authorUsername}</button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/85 to-transparent px-4 pb-5 pt-16 sm:mx-auto sm:max-w-[460px]">
        <p className="text-sm font-semibold">@{deal.authorUsername}</p>
        <p className="mt-0.5 text-[15px] font-semibold">{deal.title}</p>
        <p className="pointer-events-auto mt-1 flex flex-wrap items-center gap-x-3 text-sm text-white/80">
          {deal.price != null && <span className="font-bold text-white">{formatMoney(deal.price)}</span>}
          <span className="inline-flex items-center gap-1"><Store className="h-3.5 w-3.5" aria-hidden />{deal.store}</span>
          {link && <a href={link} target="_blank" rel="noopener noreferrer nofollow ugc" className="font-semibold text-white underline">View deal</a>}
        </p>
      </div>
    </section>
  );
}
