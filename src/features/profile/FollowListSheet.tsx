import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Sheet, Skeleton } from '@/shared/ui';
import { getApiMessage } from '@/shared/errors';
import { UserAvatar } from '@/features/social/Avatar';
import { getFollowList, type FollowListKind, type FollowPerson } from './profileService';

/** The people who follow someone, or whom they follow. Tapping a person opens their profile. */
export default function FollowListSheet({ username, kind, onClose }: {
  username: string; kind: FollowListKind | null; onClose: () => void;
}) {
  const [people, setPeople] = useState<FollowPerson[]>([]);
  const [page, setPage] = useState(0);
  const [last, setLast] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = async (next: number, signal?: AbortSignal) => {
    if (!kind) return;
    setLoading(true);
    setError('');
    try {
      const list = await getFollowList(username, kind, next, signal);
      setPeople((before) => (next === 0 ? list.people : [...before, ...list.people]));
      setPage(next);
      setLast(list.last);
    } catch (err) {
      if (!signal?.aborted) setError(getApiMessage(err, 'We couldn’t load this list.'));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    if (!kind) return;
    const c = new AbortController();
    setPeople([]);
    load(0, c.signal);
    return () => c.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, kind]);

  const title = kind === 'followers' ? 'Followers' : 'Following';
  const empty = kind === 'followers' ? `Nobody follows @${username} yet.` : `@${username} isn’t following anyone yet.`;

  return (
    <Sheet open={kind !== null} onClose={onClose} title={title} description={`@${username}`}>
      {error ? <p className="text-sm text-danger">{error}</p> : (
        <>
          {people.length === 0 && !loading && <p className="text-sm text-muted">{empty}</p>}
          <ul className="divide-y divide-line">
            {people.map((p) => (
              <li key={p.username}>
                <Link to={`/people/${encodeURIComponent(p.username)}`} onClick={onClose}
                  className="flex min-h-12 items-center gap-3 rounded-lg px-1 py-2 hover:bg-surface-2">
                  <UserAvatar username={p.username} className="h-9 w-9" />
                  <span className="flex-1 truncate text-sm font-semibold">@{p.username}</span>
                  {p.iFollow && <span className="text-xs text-muted">Following</span>}
                </Link>
              </li>
            ))}
          </ul>
          {loading && <div className="space-y-2 pt-2"><Skeleton className="h-12" /><Skeleton className="h-12" /></div>}
          {!last && !loading && (
            <Button variant="secondary" className="mt-4 w-full" onClick={() => load(page + 1)}>Load more</Button>
          )}
        </>
      )}
    </Sheet>
  );
}
