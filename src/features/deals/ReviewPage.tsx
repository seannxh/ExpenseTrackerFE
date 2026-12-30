import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/shared/ui';
import { PageLoader } from '@/shared/PageLoader';
import { getApiMessage, getStatus } from '@/shared/errors';
import { decide, getReviewQueue, type QueueItem } from './dealService';
import { timeAgo } from './time';

/** For reviewers: what the moderation agent held or removed, and what people reported. */
export default function ReviewPage() {
  const [items, setItems] = useState<QueueItem[] | null>(null);
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    getReviewQueue().then(setItems).catch((err) => {
      if (getStatus(err) === 403) setDenied(true);
      else toast.error(getApiMessage(err, 'Couldn’t load the review queue.'));
      setItems([]);
    });
  }, []);

  const act = async (item: QueueItem, action: 'RESTORE' | 'REMOVE') => {
    const key = `${item.type}-${item.id}`;
    setBusy(key);
    try {
      await decide(item, action);
      setItems((x) => (action === 'RESTORE' ? x?.filter((y) => `${y.type}-${y.id}` !== key) : x?.map((y) => (`${y.type}-${y.id}` === key ? { ...y, status: 'REMOVED' } : y))) ?? null);
      toast.success(action === 'RESTORE' ? 'Restored. Everyone can see it again.' : 'Kept removed.');
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t save that.'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/deals" className="text-sm text-muted hover:text-fg">← Deals</Link>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Review queue</h1>
      <p className="mt-1 text-[15px] text-muted">Deals and replies the checker held or removed, or that three people reported.</p>
      {items === null ? (
        <PageLoader />
      ) : denied ? (
        <p className="mt-6 text-muted">Only reviewers can open this page.</p>
      ) : items.length === 0 ? (
        <p className="mt-6 text-muted">Nothing to review right now.</p>
      ) : (
        <ul className="mt-6 divide-y divide-line">
          {items.map((it) => (
            <li key={`${it.type}-${it.id}`} className="py-4">
              <p className="text-sm text-muted">{it.type === 'POST' ? 'Deal' : 'Reply'} by {it.authorName} · {timeAgo(it.createdAt)} · {it.status === 'REMOVED' ? 'Removed' : 'Held'}{it.reports > 0 ? ` · ${it.reports} report${it.reports === 1 ? '' : 's'}` : ''}</p>
              {it.title && <p className="mt-1 font-semibold">{it.title}</p>}
              {it.body && <p className="mt-0.5 whitespace-pre-line text-[15px]">{it.body}</p>}
              <p className="mt-1 text-sm text-warn">Why: {it.reason}</p>
              <div className="mt-3 flex gap-2">
                <Button size="sm" loading={busy === `${it.type}-${it.id}`} onClick={() => act(it, 'RESTORE')}>Restore</Button>
                {it.status !== 'REMOVED' && <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => act(it, 'REMOVE')}>Remove</Button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
