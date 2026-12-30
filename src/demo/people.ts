import type { Deal, Reply } from '@/features/deals/dealService';
import type { Message, Person, Relationship } from '@/features/social/socialService';

/* Made-up people for the demo: friends, chats and the deals board. All of it lives in this browser tab. */

const ME = 'sam_rivera';
let nextId = 50_000;
const DAY = 24 * 60;
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

const FIRST = ['ana', 'ben', 'carla', 'dev', 'ellie', 'finn', 'grace', 'hugo', 'iris', 'jonah', 'kira', 'luca', 'nora', 'owen', 'tess', 'zoe'];
const LAST = ['saves', 'budgets', 'cooks', 'reads', 'bikes', 'hikes', 'plants', 'bakes'];
const KNOWN = ['maya_saves', 'priya_k', 'devon_budgets', 'leo_spends'];
const followers = [...KNOWN, ...LAST.flatMap((l) => FIRST.map((f) => `${f}_${l}`))].slice(0, 128);
const following = new Set(followers.slice(0, 96));

const friends = new Map<string, string>([['maya_saves', ago(140 * DAY)], ['priya_k', ago(92 * DAY)], ['devon_budgets', ago(31 * DAY)]]);
const incoming = new Map<number, { username: string; since: string }>([[1, { username: 'leo_spends', since: ago(5 * 60) }]]);
const outgoing = new Map<number, { username: string; since: string }>([[2, { username: 'nora_bakes', since: ago(2 * DAY) }]]);
const blocked = new Set<string>();

const findRequest = (requests: typeof incoming, username: string) => [...requests].find(([, r]) => r.username === username);
function person(username: string): Person {
  const got = findRequest(incoming, username);
  const sent = findRequest(outgoing, username);
  const relationship: Relationship = username === ME ? 'SELF' : blocked.has(username) ? 'BLOCKED' : friends.has(username) ? 'FRIENDS'
    : got ? 'REQUEST_RECEIVED' : sent ? 'REQUEST_SENT' : 'NONE';
  return { username, relationship, requestId: (got ?? sent)?.[0] ?? null, since: friends.get(username) ?? (got ?? sent)?.[1].since ?? null };
}

/* ---- Deals ---- */
const deal = (id: number, authorUsername: string, title: string, store: string, category: string, price: number | null, minutes: number, more: Partial<Deal> = {}): Deal => ({
  id, title, body: null, category, store, url: null, price, channel: 'IN_STORE', city: null, expiresOn: null, videoUrl: null, hasImage: false, status: 'VISIBLE',
  score: 1, commentCount: 0, authorUsername, saved: false, mine: authorUsername === ME, myVote: 0, createdAt: ago(minutes), updatedAt: null, ...more,
});
let deals: Deal[] = [
  deal(11, 'maya_saves', 'Whole bean coffee, 2.5 lb bag', 'Corner Market', 'Groceries', 12.99, 50, { body: 'Usually about $19. They had a full shelf this morning, and it keeps fine in the freezer.', score: 42, commentCount: 2, city: 'Houston' }),
  deal(12, 'priya_k', 'Three months of film streaming for the price of one', 'Lumen Films', 'Subscriptions', 15.99, 4 * 60, { body: 'For new accounts only. It renews at the full price, so set a reminder.', channel: 'ONLINE', score: 31, commentCount: 2, saved: true }),
  deal(1, ME, 'Rotisserie chicken is still $4.99', 'Corner Market', 'Groceries', 4.99, 10 * DAY, { score: 18, commentCount: 1 }),
  deal(13, 'devon_budgets', 'Winter coats, half off', 'Hill & Thread', 'Clothing', 74, 26 * 60, { body: 'Last season’s colours. Returns are fine for 30 days.', score: 27 }),
  deal(14, 'grace_bikes', 'Free tune-up day for any bike', 'Spoke Shop', 'Transport', null, 2 * DAY, { body: 'Saturday only, first come first served.', score: 15 }),
  deal(2, ME, 'Noise-cancelling earbuds at $169', 'Harbor Electronics', 'Shopping', 169, 12 * DAY, { score: 23, saved: true }),
  deal(15, 'owen_cooks', 'Two tacos and a drink before 6 PM', 'Noodle bar', 'Dining Out', 8.5, 3 * DAY, { score: 36, city: 'Houston' }),
  deal(16, 'iris_reads', 'Paperbacks, buy two get one', 'Page & Spine', 'Entertainment', 9.99, 5 * DAY, { score: 12 }),
  deal(3, ME, 'Free coffee with the app on Fridays', 'Daily Grind', 'Dining Out', null, 18 * DAY, { score: 9 }),
];
const photos = new Map<number, Blob>();
let replies: Reply[] = ([
  [1, 11, 'devon_budgets', 'Picked up two, thanks!', 38], [2, 11, 'priya_k', 'Is it still there after lunch?', 20],
  [3, 12, 'maya_saves', 'Worked for me just now.', 180], [5, 12, ME, 'Just used it. Thanks for the heads-up on the renewal.', 150], [4, 1, 'maya_saves', 'The best deal in the store.', 9 * DAY],
] as const).map(([id, postId, authorUsername, body, m]) => ({ id, postId, parentId: null, body, status: 'VISIBLE', authorUsername, mine: authorUsername === ME, createdAt: ago(m) }));

const shown = () => deals.filter((d) => !blocked.has(d.authorUsername));
const page = (content: Deal[]) => ({ content, nextCursor: null, page: 0, totalPages: 1, last: true });
const change = (id: number, to: Partial<Deal>) => { deals = deals.map((d) => (d.id === id ? { ...d, ...to } : d)); return deals.find((d) => d.id === id); };
const block = (username?: string) => { if (username && username !== ME) { blocked.add(username); friends.delete(username); following.delete(username); } return null; };

/* ---- Messages ---- */
const line = (mine: boolean, body: string, minutes: number): Message => ({ id: nextId++, mine, body, sharedPost: null, createdAt: ago(minutes) });
const chats = new Map<string, { unread: number; messages: Message[] }>([
  ['maya_saves', { unread: 1, messages: [line(false, 'Did you see the coffee beans at Corner Market?', 50), line(true, 'No, how much?', 45), line(false, '$12.99 for 2.5 lb this week', 44), line(false, 'That grocery deal is still on!', 12)] }],
  ['devon_budgets', { unread: 0, messages: [line(false, 'How do you keep track of your emergency fund?', 27 * 60), line(true, 'I made a goal for it on Ledgerly', 26 * 60), line(false, 'Smart. Setting one up now', 26 * 60 - 5)] }],
]);
const chatWith = (username: string) => { if (!chats.has(username)) chats.set(username, { unread: 0, messages: [] }); return chats.get(username)!; };

/** Someone else's profile. You follow each other or it stays private, as in the real app. */
function showcase(username: string) {
  const followsMe = followers.includes(username);
  const iFollow = following.has(username);
  const visible = followsMe && iFollow;
  const followStatus = visible ? 'MUTUAL' : followsMe ? 'FOLLOWS_YOU' : iFollow ? 'YOU_FOLLOW' : 'NONE';
  if (!visible) return { username, followStatus, visible };
  const n = [...username].reduce((s, c) => s + c.charCodeAt(0), 0);
  return {
    username, followStatus, visible, followers: 20 + (n % 90), following: 12 + (n % 60), percentSaved: 8 + (n % 21),
    level: { number: 2, name: 'Saver', nextAt: 400 }, badges: [{ id: 'dreamer', name: 'Dreamer', description: 'Set a savings goal' }], assets: [],
    posts: deals.filter((d) => d.authorUsername === username).map(({ id, title, store, price, hasImage, createdAt }) => ({ id, title, store, price, hasImage, createdAt })),
    comments: [], avatarPhoto: false, coverPhoto: false,
  };
}

export const mySocial = () => ({
  followers: followers.length, following: following.size,
  posts: deals.filter((d) => d.mine).map(({ id, title, store, price, hasImage, createdAt }) => ({ id, title, store, price, hasImage, createdAt })),
  comments: replies.filter((r) => r.mine).map((r) => ({ id: r.id, postId: r.postId, postTitle: deals.find((d) => d.id === r.postId)?.title ?? '', body: r.body, createdAt: r.createdAt })),
});

type Body = Record<string, unknown>;

/** Answers the friends, messages and deals routes. Undefined: not one of them. */
export function people(method: string, path: string, body: Body, params: Record<string, unknown> = {}, form?: FormData): unknown {
  const [a, b, c, d] = path.split('/').map(decodeURIComponent);
  const get = method === 'get';

  if (a === 'deals') {
    if (path === 'deals' && get) {
      const rows = shown().filter((x) => (!params.category || x.category === params.category) && (!params.video || x.videoUrl));
      return page(rows.sort((x, y) => (params.sort === 'top' ? y.score - x.score : y.createdAt.localeCompare(x.createdAt))));
    }
    if (path === 'deals') { const made = deal(nextId++, ME, '', '', 'Other', null, 0, body as Partial<Deal>); deals.push(made); return made; }
    if (b === 'saved') return page(shown().filter((x) => x.saved));
    if (b === 'review') return c === 'access' ? { reviewer: false } : undefined;
    if (b === 'blocked') { const names = [...blocked]; if (get) return names.map((username, i) => ({ id: i + 1, username, blockedAt: ago(1) })); blocked.delete(names[Number(c) - 1]); return null; }
    if (b === 'comments') {
      const id = Number(c);
      if (d === 'report') return null;
      if (d === 'block-author') return block(replies.find((r) => r.id === id)?.authorUsername);
      const gone = replies.find((r) => r.id === id);
      replies = replies.filter((r) => r.id !== id && r.parentId !== id);
      if (gone) change(gone.postId, { commentCount: replies.filter((r) => r.postId === gone.postId).length });
      return null;
    }
    const id = Number(b);
    const found = deals.find((x) => x.id === id);
    if (!found) return undefined;
    if (!c && method === 'delete') { deals = deals.filter((x) => x.id !== id); return null; }
    if (c === 'save') return change(id, { saved: Boolean(body.saved) });
    if (c === 'vote') return change(id, { myVote: body.value as Deal['myVote'], score: found.score - found.myVote + Number(body.value) });
    if (c === 'report') return null;
    if (c === 'block-author') return block(found.authorUsername);
    if (c === 'image' && !get && form) { photos.set(id, form.get('image') as Blob); return change(id, { hasImage: true }); }
    if (c === 'image') return photos.get(id);
    if (c === 'comments' && get) return replies.filter((r) => r.postId === id && !blocked.has(r.authorUsername));
    if (c === 'comments') {
      const made: Reply = { id: nextId++, postId: id, parentId: (body.parentId as number) ?? null, body: String(body.body), status: 'VISIBLE', authorUsername: ME, mine: true, createdAt: ago(0) };
      replies.push(made);
      change(id, { commentCount: found.commentCount + 1 });
      return made;
    }
    return undefined;
  }

  if (a === 'friends') {
    if (path === 'friends') return [...friends.keys()].map(person);
    if (path === 'friends/requests' && get) return { incoming: [...incoming.values()].map((r) => person(r.username)), outgoing: [...outgoing.values()].map((r) => person(r.username)) };
    if (path === 'friends/requests') { const username = String(body.username); outgoing.set(nextId++, { username, since: ago(0) }); return person(username); }
    if (b === 'requests') {
      const id = Number(c);
      const from = incoming.get(id)?.username;
      incoming.delete(id);
      outgoing.delete(id);
      if (d === 'accept' && from) { friends.set(from, ago(0)); return person(from); }
      return null;
    }
    friends.delete(b);
    return null;
  }

  if (a === 'messages') {
    if (path === 'messages' && get) {
      return [...chats].filter(([, chat]) => chat.messages.length).map(([username, { unread, messages }]) => {
        const lately = messages[messages.length - 1];
        return { username, preview: lately.body ?? 'Shared a deal', lastFromMe: lately.mine, lastMessageAt: lately.createdAt, unread, canMessage: !blocked.has(username) };
      }).sort((x, y) => y.lastMessageAt.localeCompare(x.lastMessageAt));
    }
    if (path === 'messages') {
      const shared = deals.find((x) => x.id === body.sharedPostId);
      const sent: Message = { ...line(true, '', 0), body: (body.body as string) ?? null, sharedPost: shared ? { ...shared, available: true } : null };
      const chat = chatWith(String(body.to));
      chat.messages.push(sent);
      // Nobody is on the other end, so say so instead of leaving them waiting.
      if (!chat.messages.some((m) => m.body?.startsWith('(Demo)'))) setTimeout(() => chat.messages.push(line(false, '(Demo) I’m a made-up person, so I can’t write back. In the real app this goes to your friend.', 0)), 2500);
      return sent;
    }
    if (path === 'messages/unread') return { messages: [...chats.values()].reduce((s, x) => s + x.unread, 0), friendRequests: incoming.size };
    if (b === 'with' && d === 'read') { chatWith(c).unread = 0; return null; }
    if (b === 'with') {
      const after = Number(params.after ?? 0);
      return { username: c, canMessage: friends.has(c) || following.has(c), messages: params.before ? [] : chatWith(c).messages.filter((m) => m.id > after), hasOlder: false };
    }
    return c === 'report' ? null : undefined;
  }

  if (a === 'people') {
    if (path === 'people') {
      const q = String(params.q ?? '').toLowerCase();
      return followers.filter((u) => u.startsWith(q)).slice(0, 10).map(person);
    }
    if (b === ME && c !== 'followers' && c !== 'following') return undefined;
    if (!c) return person(b);
    if (c === 'showcase') return showcase(b);
    if (c === 'follow') { if (get) return undefined; if (method === 'post') following.add(b); else following.delete(b); return null; }
    if (c === 'block') { if (method === 'post') return block(b); blocked.delete(b); return null; }
    if (c === 'followers' || c === 'following') {
      const everyone = b === ME ? (c === 'followers' ? followers : [...following]) : followers.filter((u) => u !== b).slice(0, 12);
      const from = Number(params.page ?? 0) * 50;
      return { people: everyone.slice(from, from + 50).map((username) => ({ username, iFollow: following.has(username) })), page: from / 50, last: from + 50 >= everyone.length };
    }
  }
  return undefined;
}
