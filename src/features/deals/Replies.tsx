import { useEffect, useState, type FormEvent } from 'react';
import { Ban, Flag, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/shared/ui';
import { initials } from '@/shared/utils';
import { getApiMessage } from '@/shared/errors';
import { addReply, deleteReply, getReplies, type Reply } from './dealService';
import { timeAgo } from './time';

type Props = {
  postId: number;
  canReply: boolean;
  onCount: (delta: number) => void;
  onReport: (reply: Reply) => void;
  onBlock: (reply: Reply) => void;
  /** Bumped by the parent after a block, so the thread reloads without that person. */
  reloadKey?: number;
};

/** Replies under a deal, X style: top-level replies with their answers indented one step. */
export default function Replies({ postId, canReply, onCount, onReport, onBlock, reloadKey = 0 }: Props) {
  const [replies, setReplies] = useState<Reply[] | null>(null);
  const [text, setText] = useState('');
  const [answering, setAnswering] = useState<Reply | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setReplies(null);
    getReplies(postId).then(setReplies).catch((err) => { toast.error(getApiMessage(err, 'Couldn’t load replies.')); setReplies([]); });
  }, [postId, reloadKey]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      const r = await addReply(postId, text.trim(), answering?.id);
      setReplies((x) => [...(x ?? []), r]);
      setText('');
      setAnswering(null);
      if (r.status === 'VISIBLE') onCount(1);
      else toast.message('Your reply is being checked before others can see it.');
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t send that reply.'));
    } finally {
      setSending(false);
    }
  };

  const remove = async (r: Reply) => {
    try {
      await deleteReply(r.id);
      setReplies((x) => (x ?? []).filter((y) => y.id !== r.id).map((y) => (y.parentId === r.id ? { ...y, parentId: null } : y)));
      if (r.status === 'VISIBLE') onCount(-1);
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t delete that reply.'));
    }
  };

  if (replies === null) return <Loader2 className="my-3 h-4 w-4 animate-spin text-muted" aria-label="Loading replies" />;
  const top = replies.filter((r) => !r.parentId || !replies.some((p) => p.id === r.parentId));
  const answers = (id: number) => replies.filter((r) => r.parentId === id);

  const row = (r: Reply, nested: boolean) => (
    <li key={r.id} className={nested ? 'ml-10' : ''}>
      <div className="flex gap-2.5 py-2">
        <div aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-bold text-muted">{initials(r.authorName)}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-sm">
            <span className="font-semibold">{r.authorName}</span>
            <span className="text-muted">· {timeAgo(r.createdAt)}</span>
          </div>
          {r.status !== 'VISIBLE' && <p className="text-xs font-medium text-warn">Being checked. Only you can see this.</p>}
          <p className="whitespace-pre-line text-pretty text-[15px]">{r.body}</p>
          <div className="mt-0.5 flex items-center gap-3 text-xs text-muted">
            {canReply && r.status === 'VISIBLE' && <button onClick={() => setAnswering(r)} className="hover:text-fg cursor-pointer">Reply</button>}
            {r.mine ? (
              <button onClick={() => remove(r)} className="inline-flex items-center gap-1 hover:text-danger cursor-pointer"><Trash2 className="h-3 w-3" aria-hidden />Delete</button>
            ) : (
              <>
                <button onClick={() => onReport(r)} className="inline-flex items-center gap-1 hover:text-fg cursor-pointer"><Flag className="h-3 w-3" aria-hidden />Report</button>
                <button onClick={() => onBlock(r)} className="inline-flex items-center gap-1 hover:text-danger cursor-pointer"><Ban className="h-3 w-3" aria-hidden />Block</button>
              </>
            )}
          </div>
        </div>
      </div>
    </li>
  );

  return (
    <div className="mt-2 border-t border-line pt-2">
      {replies.length === 0 && <p className="py-2 text-sm text-muted">No replies yet.</p>}
      <ul>
        {top.map((r) => (
          <div key={r.id}>
            {row(r, false)}
            {answers(r.id).map((a) => row(a, true))}
          </div>
        ))}
      </ul>
      {canReply && (
        <form onSubmit={send} className="mt-2">
          {answering && (
            <p className="mb-1 text-xs text-muted">Replying to {answering.authorName} · <button type="button" onClick={() => setAnswering(null)} className="underline cursor-pointer">cancel</button></p>
          )}
          <div className="flex gap-2">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Add a reply"
              aria-label="Add a reply" className="h-10 min-w-0 flex-1 rounded-full border border-line bg-surface px-4 text-base focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/40 sm:text-sm" />
            <Button type="submit" size="sm" className="h-10 rounded-full" loading={sending} disabled={!text.trim()}>Reply</Button>
          </div>
        </form>
      )}
    </div>
  );
}
