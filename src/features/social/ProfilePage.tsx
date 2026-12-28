import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Ban, Check, MessageCircle, UserMinus, UserPlus } from 'lucide-react';
import { Button, Card, ConfirmDialog, Skeleton } from '@/shared/ui';
import { getApiMessage, getStatus } from '@/shared/errors';
import { cn } from '@/shared/utils';
import {
  acceptFriendRequest, blockPerson, cancelFriendRequest, followPerson, getFollowers, getFollowing, getPerson,
  removeFollower, sendFriendRequest, unblockPerson, unfollowPerson, type FollowList, type PublicProfile,
} from './socialService';
import { handle } from './usernames';
import { UserAvatar } from './Avatar';

type ListKind = 'followers' | 'following';

/** Someone's page: @username, follow counts, Follow and Add friend, and who follows them. */
export default function ProfilePage() {
  const { username = '' } = useParams();
  const navigate = useNavigate();
  const [p, setP] = useState<PublicProfile | null>(null);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [list, setList] = useState<{ kind: ListKind; data: FollowList } | null>(null);
  const [blockOpen, setBlockOpen] = useState(false);

  const load = useCallback(() => {
    setMissing(false);
    getPerson(username).then(setP).catch((err) => { if (getStatus(err) === 404) setMissing(true); else toast.error(getApiMessage(err)); });
  }, [username]);
  useEffect(() => { setP(null); setList(null); load(); }, [load]);

  const run = async (action: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    try {
      const res = await action();
      if (res && typeof res === 'object' && 'followers' in res) setP(res as PublicProfile); else load();
      if (done) toast.success(done);
      if (list) showList(list.kind);
    } catch (err) {
      toast.error(getApiMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const showList = async (kind: ListKind) => {
    try {
      setList({ kind, data: await (kind === 'followers' ? getFollowers(username) : getFollowing(username)) });
    } catch (err) {
      toast.error(getApiMessage(err));
    }
  };

  const block = async () => {
    setBlockOpen(false);
    await run(() => blockPerson(username), `Blocked ${handle(username)}`);
  };

  if (missing) return <p className="mx-auto max-w-3xl py-12 text-center text-muted">This account isn’t available.</p>;
  if (!p) return <div className="mx-auto max-w-3xl space-y-4"><Skeleton className="h-40" /></div>;

  const self = p.relationship === 'SELF';
  const blocked = p.relationship === 'BLOCKED';
  const stat = (label: string, n: number, kind?: ListKind) => (
    <button type="button" disabled={!kind} onClick={() => kind && showList(kind)}
      className={cn('text-left', kind && 'cursor-pointer hover:underline', list?.kind === kind && 'text-brand')}>
      <span className="font-bold tabular-nums">{n}</span> <span className="text-muted">{label}</span>
    </button>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card className="p-6">
        <div className="flex items-start gap-4">
          <UserAvatar username={p.username} className="h-16 w-16 text-xl" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-extrabold tracking-tight">{handle(p.username)}</h1>
            {p.followsMe && !self && <p className="mt-0.5 text-xs font-medium text-muted">Follows you</p>}
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
              {stat(p.followers === 1 ? 'follower' : 'followers', p.followers, 'followers')}
              {stat('following', p.following, 'following')}
              {stat(p.posts === 1 ? 'deal' : 'deals', p.posts)}
            </div>
          </div>
        </div>

        {self ? (
          <p className="mt-5 text-sm text-muted">This is how other people see you. Change your @username in <Link to="/settings" className="font-semibold text-brand hover:underline">Settings</Link>.</p>
        ) : blocked ? (
          <div className="mt-5 flex items-center gap-3">
            <p className="text-sm text-muted">You blocked {handle(p.username)}.</p>
            <Button size="sm" variant="secondary" loading={busy} onClick={() => run(() => unblockPerson(p.username), `Unblocked ${handle(p.username)}`)}>Unblock</Button>
          </div>
        ) : (
          <div className="mt-5 flex flex-wrap gap-2">
            {p.iFollow
              ? <Button variant="secondary" loading={busy} onClick={() => run(() => unfollowPerson(p.username))}>Following</Button>
              : <Button loading={busy} onClick={() => run(() => followPerson(p.username))}>{p.followsMe ? 'Follow back' : 'Follow'}</Button>}
            {p.relationship === 'FRIENDS' && (
              <Link to={`/messages/${p.username}`} className="inline-flex h-11 items-center gap-2 rounded-md border border-line px-4 text-sm font-semibold hover:bg-surface-2"><MessageCircle className="h-4 w-4" aria-hidden /> Message</Link>
            )}
            {p.relationship === 'NONE' && <Button variant="secondary" disabled={busy} onClick={() => run(() => sendFriendRequest(p.username), 'Friend request sent')}><UserPlus className="h-4 w-4" aria-hidden /> Add friend</Button>}
            {p.relationship === 'REQUEST_SENT' && <Button variant="secondary" disabled={busy} onClick={() => run(() => cancelFriendRequest(p.requestId!))}>Friend request sent</Button>}
            {p.relationship === 'REQUEST_RECEIVED' && <Button variant="secondary" disabled={busy} onClick={() => run(() => acceptFriendRequest(p.requestId!), `You and ${handle(p.username)} are friends`)}><Check className="h-4 w-4" aria-hidden /> Accept friend request</Button>}
            {p.followsMe && (
              <Button variant="ghost" disabled={busy} title="They stop following you. They aren’t told." onClick={() => run(() => removeFollower(p.username), 'Removed from your followers')}><UserMinus className="h-4 w-4" aria-hidden /> Remove follower</Button>
            )}
            <Button variant="ghost" className="ml-auto" onClick={() => setBlockOpen(true)} aria-label={`Block ${handle(p.username)}`}><Ban className="h-4 w-4" aria-hidden /> Block</Button>
          </div>
        )}
      </Card>

      {list && (
        <Card className="p-6">
          <h2 className="text-base font-semibold">{list.kind === 'followers' ? 'Followers' : 'Following'}</h2>
          {list.data.people.length === 0 ? (
            <p className="mt-2 text-sm text-muted">{list.kind === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'}</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {list.data.people.map((x) => (
                <li key={x.username}>
                  <button type="button" onClick={() => navigate(`/u/${x.username}`)} className="flex w-full items-center gap-3 py-3 text-left hover:bg-surface-2 cursor-pointer">
                    <UserAvatar username={x.username} />
                    <span className="flex-1 truncate font-semibold">{handle(x.username)}</span>
                    {x.iFollow && <span className="text-xs text-muted">Following</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <ConfirmDialog open={blockOpen} title={`Block ${handle(p.username)}?`} confirmLabel="Block" onConfirm={block} onCancel={() => setBlockOpen(false)}
        message="They won’t be able to find you, follow you, add you or message you. You’ll stop following each other and stop being friends. They aren’t told." />
    </div>
  );
}
