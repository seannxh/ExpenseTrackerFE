import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Ban, Check, MessageCircle, Search, UserMinus, UserPlus, X } from 'lucide-react';
import { Button, Card, ConfirmDialog, Input } from '@/shared/ui';
import { Loading } from '@/shared/PageLoader';
import { getApiMessage } from '@/shared/errors';
import {
  acceptFriendRequest, blockPerson, cancelFriendRequest, declineFriendRequest, getFriendRequests, getFriends,
  removeFriend, searchPeople, sendFriendRequest, unblockPerson, type FriendRequests, type Person,
} from './socialService';
import { friendlyDate, handle, normalizeUsername } from './usernames';
import { UserAvatar } from './Avatar';
import { useUnread } from './useUnread';

type Confirm = { kind: 'unfriend' | 'block'; username: string } | null;

function Row({ person, children }: { person: Person; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 py-3">
      <UserAvatar username={person.username} />
      <div className="min-w-0 flex-1">
        <Link to={`/people/${person.username}`} className="block truncate font-semibold hover:underline">{handle(person.username)}</Link>
        {person.since && <p className="text-xs text-muted">{person.relationship === 'FRIENDS' ? 'Friends since' : 'Sent'} {friendlyDate(person.since)}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-1">{children}</div>
    </li>
  );
}

export default function FriendsPage() {
  const { refresh: refreshBadge } = useUnread();
  const [friends, setFriends] = useState<Person[] | null>(null);
  const [requests, setRequests] = useState<FriendRequests>({ incoming: [], outgoing: [] });
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Person[]>([]);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);

  const load = useCallback(async () => {
    try {
      const [f, r] = await Promise.all([getFriends(), getFriendRequests()]);
      setFriends(f);
      setRequests(r);
      refreshBadge();
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t load your friends.'));
      setFriends([]);
    }
  }, [refreshBadge]);

  useEffect(() => { load(); }, [load]);

  const q = normalizeUsername(query);
  useEffect(() => {
    setSearching(q.length >= 2);
    if (q.length < 2) { setResults([]); return; }
    const c = new AbortController();
    const t = window.setTimeout(() => {
      searchPeople(q, c.signal).then(setResults).catch(() => { /* keep the last results */ }).finally(() => { if (!c.signal.aborted) setSearching(false); });
    }, 250);
    return () => { window.clearTimeout(t); c.abort(); };
  }, [q]);

  /** Runs one action, then reloads the lists and the search results. */
  const act = async (key: string, run: () => Promise<unknown>, done?: string) => {
    setBusy(key);
    try {
      await run();
      if (done) toast.success(done);
      await load();
      if (q.length >= 2) setResults(await searchPeople(q));
    } catch (err) {
      toast.error(getApiMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const actionFor = (p: Person) => {
    switch (p.relationship) {
      case 'NONE':
        return <Button size="sm" loading={busy === `add-${p.username}`} onClick={() => act(`add-${p.username}`, () => sendFriendRequest(p.username), `Request sent to ${handle(p.username)}`)}><UserPlus className="h-4 w-4" aria-hidden /> Add</Button>;
      case 'REQUEST_SENT':
        return <Button size="sm" variant="secondary" loading={busy === `cancel-${p.requestId}`} onClick={() => act(`cancel-${p.requestId}`, () => cancelFriendRequest(p.requestId!))}>Requested</Button>;
      case 'REQUEST_RECEIVED':
        return <Button size="sm" loading={busy === `accept-${p.requestId}`} onClick={() => act(`accept-${p.requestId}`, () => acceptFriendRequest(p.requestId!), `You and ${handle(p.username)} are friends`)}><Check className="h-4 w-4" aria-hidden /> Accept</Button>;
      case 'FRIENDS':
        return <Link to={`/messages/${p.username}`} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-3 text-sm font-semibold hover:bg-surface-2"><MessageCircle className="h-4 w-4" aria-hidden /> Message</Link>;
      case 'BLOCKED':
        return <Button size="sm" variant="secondary" loading={busy === `unblock-${p.username}`} onClick={() => act(`unblock-${p.username}`, () => unblockPerson(p.username), `Unblocked ${handle(p.username)}`)}>Unblock</Button>;
      default:
        return null;
    }
  };

  const runConfirm = async () => {
    if (!confirm) return;
    const { kind, username } = confirm;
    setConfirm(null);
    if (kind === 'unfriend') await act(`unfriend-${username}`, () => removeFriend(username), `Removed ${handle(username)}`);
    else await act(`block-${username}`, () => blockPerson(username), `Blocked ${handle(username)}`);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Friends</h1>
        <p className="mt-1 text-sm text-muted">Add people by their @username, then message them and share deals.</p>
      </div>

      <Card className="p-6">
        <Input label="Find people" placeholder="@username" value={query} autoCapitalize="none" autoCorrect="off" spellCheck={false}
          left={<Search className="h-4 w-4" aria-hidden />} onChange={(e) => setQuery(e.target.value)}
          hint={q.length > 0 && q.length < 2 ? 'Type at least 2 letters.' : undefined} />
        {q.length >= 2 && (
          results.length === 0 && searching ? <Loading label="Looking for people" /> : results.length === 0
            ? <p className="mt-4 text-sm text-muted">No one with a username starting with {handle(q)}.</p>
            : <ul className="mt-2 divide-y divide-line">{results.map((p) => <Row key={p.username} person={p}>{actionFor(p)}</Row>)}</ul>
        )}
      </Card>

      {requests.incoming.length > 0 && (
        <Card className="p-6">
          <h2 className="text-base font-semibold">Friend requests</h2>
          <ul className="mt-2 divide-y divide-line">
            {requests.incoming.map((p) => (
              <Row key={p.requestId} person={p}>
                <Button size="sm" loading={busy === `accept-${p.requestId}`} onClick={() => act(`accept-${p.requestId}`, () => acceptFriendRequest(p.requestId!), `You and ${handle(p.username)} are friends`)}><Check className="h-4 w-4" aria-hidden /> Accept</Button>
                <Button size="sm" variant="ghost" aria-label={`Decline ${handle(p.username)}`} loading={busy === `decline-${p.requestId}`} onClick={() => act(`decline-${p.requestId}`, () => declineFriendRequest(p.requestId!))}><X className="h-4 w-4" aria-hidden /></Button>
              </Row>
            ))}
          </ul>
        </Card>
      )}

      <Card className="p-6">
        <h2 className="text-base font-semibold">Your friends</h2>
        {friends === null ? (
          <Loading label="Loading your friends" />
        ) : friends.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No friends yet. Search for someone’s @username above.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {friends.map((p) => (
              <Row key={p.username} person={p}>
                {actionFor(p)}
                <Button size="sm" variant="ghost" aria-label={`Remove ${handle(p.username)}`} title="Remove friend" onClick={() => setConfirm({ kind: 'unfriend', username: p.username })}><UserMinus className="h-4 w-4" aria-hidden /></Button>
                <Button size="sm" variant="ghost" aria-label={`Block ${handle(p.username)}`} title="Block" onClick={() => setConfirm({ kind: 'block', username: p.username })}><Ban className="h-4 w-4" aria-hidden /></Button>
              </Row>
            ))}
          </ul>
        )}
      </Card>

      {requests.outgoing.length > 0 && (
        <Card className="p-6">
          <h2 className="text-base font-semibold">Requests you sent</h2>
          <ul className="mt-2 divide-y divide-line">
            {requests.outgoing.map((p) => (
              <Row key={p.requestId} person={p}>
                <Button size="sm" variant="secondary" loading={busy === `cancel-${p.requestId}`} onClick={() => act(`cancel-${p.requestId}`, () => cancelFriendRequest(p.requestId!))}>Cancel</Button>
              </Row>
            ))}
          </ul>
        </Card>
      )}

      <ConfirmDialog open={!!confirm}
        title={confirm?.kind === 'block' ? `Block ${handle(confirm.username)}?` : `Remove ${handle(confirm?.username ?? '')}?`}
        message={confirm?.kind === 'block'
          ? 'They won’t be able to find you, add you or message you, and you’ll stop being friends. They aren’t told.'
          : 'You’ll stop being friends and can’t message each other. Your chat history stays.'}
        confirmLabel={confirm?.kind === 'block' ? 'Block' : 'Remove'}
        onConfirm={runConfirm} onCancel={() => setConfirm(null)} />
    </div>
  );
}
