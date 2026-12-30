import { AxiosError, type AxiosAdapter, type AxiosResponse } from 'axios';
import type { Expense } from '@/features/expenses/expenseService';
import { byCategory, inMonth, monthKey, monthName, shiftMonth, sum } from '@/shared/analytics';
import { CATEGORIES, formatMoney, toISODate } from '@/shared/utils';

/* In-browser stand-in for the backend. Same routes and shapes; the "assistant" is a few pattern matches. */

type Row = Expense & { id: number };
let nextId = 1;
const demoPhotos = new Map<number, Blob>();

const MONTHLY: [number, string, number, string][] = [
  [1, 'Rent', 1450, 'Rent'], [3, 'Water and power', 96.4, 'Utilities'], [5, 'Home internet', 55, 'Internet'], [6, 'Phone plan', 35, 'Phone'],
  [8, 'Film streaming', 15.99, 'Subscriptions'], [12, 'Music streaming', 10.99, 'Subscriptions'], [14, 'Climbing gym', 62, 'Gym'], [19, 'Cloud storage', 2.99, 'Subscriptions'],
];
const VARIED: [string, string, number, number, number][] = [ // title, category, low, high, every n days
  ['Corner Market', 'Groceries', 38, 82, 6], ['Farmers market', 'Groceries', 16, 34, 7], ['Noodle bar', 'Dining Out', 14, 29, 5],
  ['Coffee and a bagel', 'Dining Out', 6, 11, 4], ['Transit card top-up', 'Public Transit', 20, 25, 9], ['Gas station', 'Gas', 32, 47, 13], ['Pharmacy', 'Healthcare', 8, 26, 17],
];

function seed(now = new Date()): Row[] {
  let s = 7;
  const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const today = toISODate(now);
  const rows: Row[] = [];
  const add = (date: string, title: string, amount: number, category: string) => { if (date <= today) rows.push({ id: nextId++, date, title, amount: Math.round(amount * 100) / 100, category }); };
  for (let back = 5; back >= 0; back--) {
    const key = shiftMonth(monthKey(now), -back);
    const at = (d: number) => `${key}-${String(d).padStart(2, '0')}`;
    for (const [d, t, a, c] of MONTHLY) add(at(d), t, a, c);
    VARIED.forEach(([t, c, lo, hi, every], i) => { for (let d = 1 + ((i * 2) % every); d <= 28; d += every) add(at(d), t, lo + rand() * (hi - lo), c); });
    for (const d of [1, 15]) if (at(d) <= today) rows.push({ id: nextId++, date: at(d), title: 'Paycheck from Northwind', amount: 1700, category: 'Paycheck', kind: 'INCOME' });
    if (back === 3) add(at(16), 'Winter coat', 148, 'Clothing');
    if (back === 3) rows.push(...(at(23) <= today ? [{ id: nextId++, date: at(23), title: 'Winter coat returned', amount: 148, category: 'Clothing', kind: 'REFUND' as const }] : []));
    if (back === 1) add(at(21), 'Concert tickets', 84, 'Entertainment');
    if (back === 0) { add(at(9), 'Birthday dinner for Mei', 118.5, 'Dining Out'); add(at(2), 'Tapas with the team', 46.2, 'Dining Out'); }
  }
  return rows;
}

const db = { rows: seed(), profile: { id: 1, name: 'Sam Rivera', email: 'sam@example.com', oauthUser: false, createdAt: '2026-02-11T00:00:00Z', monthlyTakeHome: 3400, subscriptionAlerts: true, emailVerified: true },
  budgets: [{ category: 'Dining Out', amount: 400 }, { category: 'Groceries', amount: 450 }],
  privacy: { photos: true, netWorth: false, spending: false, posts: true, comments: true },
  assets: [] as DemoAsset[], goals: [] as DemoGoal[] };

type DemoAsset = { id: number; type: string; name: string; value: number; loanBalance?: number | null; equity?: number; debt?: boolean; [k: string]: unknown };
const isDebt = (a: DemoAsset) => a.type === 'CREDIT_CARD' || a.type === 'LOAN';
const withEquity = (a: DemoAsset): DemoAsset => ({ ...a, debt: isDebt(a), equity: isDebt(a) ? -a.value : a.value - (a.loanBalance ?? 0) });
db.assets = [
  { id: 9001, type: 'CASH', name: 'Savings', value: 8200, showOnProfile: false },
  { id: 9002, type: 'RETIREMENT', name: 'Roth IRA', value: 14350, showOnProfile: false },
  { id: 9003, type: 'VEHICLE', name: 'Car', value: 21000, loanBalance: 9400, interestRate: 5.9, paymentsLeft: 30, showOnProfile: false },
].map(withEquity);
type DemoGoal = { id: number; title: string; targetAmount: number; savedAmount: number; imageUrl: string };
const DEMO_BADGES = [
  { id: 'dreamer', name: 'Dreamer', description: 'Set a savings goal' },
  { id: 'in-the-green', name: 'In the green', description: 'Saved money last month' },
  { id: 'streak-3', name: '3-month streak', description: 'Saved three months in a row' },
  { id: 'twenty', name: '20% club', description: 'Saved a fifth of a month’s income' },
];
const DEMO_POSTS = [
  { id: 1, title: 'Costco rotisserie chicken still $4.99', store: 'Costco', price: 4.99, hasImage: false, createdAt: '2026-12-20T15:00:00Z' },
  { id: 2, title: 'AirPods Pro 2 at $169', store: 'Target', price: 169, hasImage: false, createdAt: '2026-12-18T15:00:00Z' },
  { id: 3, title: 'Free coffee with the app on Fridays', store: 'Starbucks', price: null, hasImage: false, createdAt: '2026-12-12T15:00:00Z' },
];
const goalView = (g: DemoGoal) => {
  const percent = Math.min(100, Math.floor((g.savedAmount / g.targetAmount) * 100));
  const left = g.targetAmount - g.savedAmount;
  return { ...g, percent, daysToGo: left > 0 ? Math.ceil((left * 30) / 600) : null, achievedAt: left <= 0 ? new Date().toISOString() : null };
};
db.goals = [
  { id: 9101, title: 'Trip to Portugal', targetAmount: 2400, savedAmount: 900, imageUrl: 'preset:trip' },
  { id: 9102, title: 'New laptop', targetAmount: 1500, savedAmount: 1320, imageUrl: 'preset:laptop' },
];
function netWorth() {
  const owned = db.assets.filter((a) => !isDebt(a)).reduce((s, a) => s + a.value, 0);
  const owed = db.assets.reduce((s, a) => s + (isDebt(a) ? a.value : a.loanBalance ?? 0), 0);
  return { owned, owed, netWorth: owned - owed, assets: db.assets };
}

const GUESS: [RegExp, string][] = [
  [/coffee|lunch|dinner|breakfast|restaurant|pizza|noodle|taco|burger/, 'Dining Out'], [/grocer|market|supermarket/, 'Groceries'], [/\bgas\b|fuel/, 'Gas'],
  [/bus|train|metro|transit/, 'Public Transit'], [/taxi|ride|parking/, 'Transport'], [/movie|concert|game/, 'Entertainment'], [/shirt|shoes|coat|clothes/, 'Clothing'], [/doctor|pharmacy|medicine/, 'Healthcare'],
];
const list = (rows: Row[]) => rows.map((r) => r.id);

function reply(text: string) {
  const q = text.toLowerCase();
  const now = new Date();
  const several = [...text.matchAll(/([a-z][a-z ]*?)\s+\$?(\d+(?:\.\d{1,2})?)/gi)];
  if (several.length > 1 && !/how much/.test(q)) {
    const pendingExpenses = several.map(([, raw, n]) => {
      const what = raw.trim().replace(/^(and|i spent|spent|i bought|bought)\s+/i, '');
      return { title: what[0].toUpperCase() + what.slice(1), amount: Number(n), category: GUESS.find(([re]) => re.test(what.toLowerCase()))?.[1] ?? 'Other', date: toISODate(now) };
    });
    return { response: `I’ve got ${pendingExpenses.length} expenses there. Save the ones that look right.`, pendingExpenses };
  }
  const amount = /\$?(\d+(?:\.\d{1,2})?)/.exec(q);
  if (amount && /spent|bought|paid|log|add/.test(q) && !/how much/.test(q)) {
    const what = /(?:on|for|at)\s+(?:a |an |the |my )?(.+?)(?:\s+(?:today|yesterday))?[.!]?$/i.exec(text)?.[1] ?? 'Expense';
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (/yesterday/.test(q) ? 1 : 0));
    const category = GUESS.find(([re]) => re.test(q))?.[1] ?? 'Other';
    return { response: 'Here’s what I have. Save it if it looks right.', pendingExpense: { title: what[0].toUpperCase() + what.slice(1), amount: Number(amount[1]), category, date: toISODate(date) } };
  }
  const key = /last month/.test(q) ? shiftMonth(monthKey(now), -1) : monthKey(now);
  const when = `in ${monthName(key)}`;
  const rows = inMonth(db.rows, key) as Row[];
  if (/subscription|repeat|recurring/.test(q)) {
    const subs = rows.filter((r) => r.category === 'Subscriptions');
    return { response: `You have ${subs.length} subscriptions ${when}, ${formatMoney(sum(subs))} in total: ${subs.map((r) => `${r.title.toLowerCase()} ${formatMoney(r.amount)}`).join(', ')}.`, citedExpenseIds: list(subs) };
  }
  if (/biggest|top|most|categor/.test(q)) {
    const top = byCategory(rows).slice(0, 3);
    return { response: `Your three biggest categories ${when} are ${top.map((c) => `${c.name.toLowerCase()} (${formatMoney(c.value)})`).join(', ')}.`, citedExpenseIds: list(rows.filter((r) => top.some((c) => c.name === r.category))) };
  }
  if (/how much|spend|spent|total/.test(q)) {
    const cat = [...CATEGORIES].sort((a, b) => b.length - a.length).find((c) => q.includes(c.toLowerCase()));
    const hit = cat ? rows.filter((r) => r.category === cat || (cat === 'Food' && ['Groceries', 'Dining Out'].includes(r.category))) : rows;
    return { response: hit.length ? `You spent ${formatMoney(sum(hit))}${cat ? ` on ${cat.toLowerCase()}` : ''} ${when}, across ${hit.length} expense${hit.length === 1 ? '' : 's'}.` : `I don’t see any ${cat?.toLowerCase()} expenses ${when}.`, citedExpenseIds: list(hit) };
  }
  return { response: 'In this demo I can total a category, list subscriptions, find your biggest categories, or log something like “I spent $12 on lunch”.' };
}

export const demoEmail = () => db.profile.email;

export const demoAdapter: AxiosAdapter = async (config) => {
  const path = String(config.url).replace(/^\//, '');
  const method = (config.method ?? 'get').toLowerCase();
  const body = typeof config.data === 'string' ? JSON.parse(config.data) : {};
  const ok = async (data: unknown, wait = 120): Promise<AxiosResponse> => { await new Promise((r) => setTimeout(r, wait)); return { data, status: 200, statusText: 'OK', headers: {}, config }; };
  const id = Number(/^expenses\/(\d+)$/.exec(path)?.[1]);

  if (path === 'expenses/myexpense') return ok([...db.rows].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id));
  if (path === 'expenses/create') { const row = { ...body, id: nextId++ }; db.rows.push(row); return ok(row); }
  if (id && method === 'put') { db.rows = db.rows.map((r) => (r.id === id ? { ...body, id } : r)); return ok({ ...body, id }); }
  if (id && method === 'delete') { db.rows = db.rows.filter((r) => r.id !== id); return ok('Expense deleted'); }
  if (path === 'bank') return ok({ enabled: false, connections: [] });
  if (path === 'budgets') {
    if (method === 'put') db.budgets = [...db.budgets.filter((b) => b.category !== body.category), ...(body.amount > 0 ? [body] : [])].sort((a, b) => a.category.localeCompare(b.category));
    return ok(db.budgets);
  }
  // No model runs here, so every photo gives the same made-up receipt.
  if (path === 'receipts/scan') return ok({ expense: { title: 'Sample receipt (demo)', amount: 18.6, category: 'Groceries', date: toISODate(new Date()) }, needsReview: false }, 900);
  if (path === 'expenses/import') {
    const has = (e: Expense) => db.rows.some((r) => r.date === e.date && r.amount === e.amount && r.title.toLowerCase() === e.title.toLowerCase());
    const added = (body.expenses as Expense[]).filter((e) => !has(e)).map((e) => ({ ...e, id: nextId++ }));
    db.rows.push(...added);
    return ok({ added, skipped: body.expenses.length - added.length });
  }
  // The deals board is shared with other people, so the demo shows it empty.
  if (path === 'deals' && method === 'get') return ok({ content: [], nextCursor: null, page: 0, totalPages: 0, last: true });
  if (path === 'deals/blocked') return ok([]);
  if (path === 'deals/saved') return ok({ content: [], nextCursor: null, page: 0, totalPages: 0, last: true });
  if (path === 'deals/review/access') return ok({ reviewer: false });
  if (path === 'watched-items' && method === 'get') return ok([]); // watching needs the real backend
  if (path === 'chat') return ok(reply(body.message), 500);
  // A made-up profile with a few assets, so the Profile page has something to show.
  // Made-up people for the Followers and Following lists on the demo profile.
  const followList = path.match(/^people\/sam_rivera\/(followers|following)$/)?.[1];
  if (followList) {
    const people = followList === 'followers'
      ? [{ username: 'maya_saves', iFollow: true }, { username: 'devon_budgets', iFollow: false }, { username: 'priya_k', iFollow: true }]
      : [{ username: 'maya_saves', iFollow: true }, { username: 'priya_k', iFollow: true }];
    return ok({ people, page: 0, last: true });
  }
  if (path === 'people/sam_rivera/showcase') {
    return ok({ username: 'sam_rivera', followStatus: 'SELF', visible: true, netWorth: netWorth().netWorth, assets: db.assets,
      posts: DEMO_POSTS, comments: [], privacy: db.privacy, followers: 128, following: 96, percentSaved: 22,
      level: { number: 3, name: 'Stacker', nextAt: 800 }, badges: DEMO_BADGES, goals: db.goals.map(goalView), avatarPhoto: false, coverPhoto: false });
  }
  // Uploaded home and car photos stay in this browser tab only.
  const photoOf = path.match(/^(?:people\/[^/]+\/)?assets\/(\d+)\/image$/)?.[1];
  if (photoOf && method === 'post') {
    const file = (config.data as FormData).get('image') as Blob;
    demoPhotos.set(Number(photoOf), file);
    db.assets = db.assets.map((x) => (x.id === Number(photoOf) ? { ...x, photoUpdatedAt: new Date().toISOString() } : x));
    return ok(db.assets.find((x) => x.id === Number(photoOf)));
  }
  if (photoOf && method === 'delete') {
    demoPhotos.delete(Number(photoOf));
    db.assets = db.assets.map((x) => (x.id === Number(photoOf) ? { ...x, photoUpdatedAt: null } : x));
    return ok(db.assets.find((x) => x.id === Number(photoOf)));
  }
  if (photoOf && demoPhotos.has(Number(photoOf))) return ok(demoPhotos.get(Number(photoOf)));
  if (path === 'assets' && method === 'get') return ok(netWorth());
  if (path === 'assets/sync' || path === 'assets/crypto/refresh') return ok(netWorth());
  // A made-up 60 days of net worth, ending at today's demo total, so the chart has a line to draw.
  if (path === 'assets/history') {
    const days = config.params?.range === 'month' ? 30 : 60;
    const today = netWorth().netWorth;
    return ok(Array.from({ length: days }, (_, i) => {
      const d = new Date(Date.now() - (days - 1 - i) * 86_400_000);
      const net = Math.round(today - (days - 1 - i) * 85 + Math.sin(i / 3) * 400);
      return { day: d.toISOString().slice(0, 10), owned: net, owed: 0, net };
    }));
  }
  if (path === 'assets' && method === 'post') { const a = { ...body, id: nextId++ }; db.assets.push(withEquity(a)); return ok(withEquity(a)); }
  const assetId = path.match(/^assets\/(\d+)$/)?.[1];
  if (assetId && method === 'put') { const a = withEquity({ ...body, id: Number(assetId) }); db.assets = db.assets.map((x) => (x.id === a.id ? a : x)); return ok(a); }
  if (assetId && method === 'delete') { db.assets = db.assets.filter((x) => x.id !== Number(assetId)); return ok(null); }
  if (/^assets\/\d+\/revalue$/.test(path)) {
    const response = { data: { message: 'Home estimates need the real backend.' }, status: 503, statusText: 'Unavailable', headers: {}, config } as AxiosResponse;
    throw new AxiosError('Not in demo', 'ERR_BAD_RESPONSE', config, null, response);
  }
  if (path === 'crypto/search') {
    const all = [{ id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC', thumb: null }, { id: 'ethereum', name: 'Ethereum', symbol: 'ETH', thumb: null }, { id: 'solana', name: 'Solana', symbol: 'SOL', thumb: null }];
    const q = String(config.params?.q ?? '').toLowerCase();
    return ok(all.filter((c) => c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q)));
  }
  if (path === 'progress') {
    return ok({ monthIncome: 3400, monthSpending: 2650, monthSaved: 750, percentSaved: 22, monthlyPace: 600, streakMonths: 3,
      goalsHit: 0, points: 466, level: { number: 3, name: 'Stacker', nextAt: 800 }, badges: DEMO_BADGES });
  }
  if (path === 'goals' && method === 'get') return ok(db.goals.map(goalView));
  if (path === 'goals' && method === 'post') { const g = { ...body, id: nextId++ }; db.goals.push(g); return ok(goalView(g)); }
  const goalId = path.match(/^goals\/(\d+)$/)?.[1];
  if (goalId && method === 'put') { const g = { ...body, id: Number(goalId) }; db.goals = db.goals.map((x) => (x.id === g.id ? g : x)); return ok(goalView(g)); }
  if (goalId && method === 'delete') { db.goals = db.goals.filter((x) => x.id !== Number(goalId)); return ok(null); }
  if (path === 'profile/privacy') { if (method === 'put') Object.assign(db.privacy, body); return ok(db.privacy); }
  if (path === 'auth/me') return ok(db.profile);
  if (path === 'alerts/subscriptions') {
    const soon = (days: number) => toISODate(new Date(Date.now() + days * 86_400_000));
    return ok([
      { title: 'Netflix', amount: 15.49, category: 'Subscriptions', nextCharge: soon(2) },
      { title: 'Spotify', amount: 11.99, category: 'Subscriptions', nextCharge: soon(9) },
      { title: 'Planet Fitness', amount: 24.99, category: 'Gym', nextCharge: soon(17) },
    ]);
  }
  if (path === 'auth/update') { Object.assign(db.profile, body); return ok(db.profile); }
  if (/^auth\/(login|signup|refresh)$/.test(path)) return ok({ email: db.profile.email });
  if (path === 'auth/logout') return ok({ message: 'Signed out' });
  // Friends and messages need other people, so the demo shows an empty social side.
  if (path === 'profile') return ok({ username: 'sam_rivera', canChangeUsernameAt: null, usernameChangeDays: 30 });
  if (path === 'profile/username-check') return ok({ username: config.params?.username, available: true, message: null });
  // Two made-up chats, so the Messages page has something to show. Nothing is sent anywhere.
  if (path === 'messages' && method === 'get') {
    const ago = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
    return ok([
      { username: 'maya_saves', preview: 'That grocery deal is still on!', lastFromMe: false, lastMessageAt: ago(12), unread: 1, canMessage: true },
      { username: 'devon_budgets', preview: 'Thanks, I set up the savings goal', lastFromMe: true, lastMessageAt: ago(60 * 26), unread: 0, canMessage: true },
    ]);
  }
  const demoChat = path.match(/^messages\/with\/([^/]+)$/)?.[1];
  if (demoChat && method === 'get') {
    const ago = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
    const lines: [boolean, string, number][] = demoChat === 'maya_saves'
      ? [[false, 'Did you see the coffee beans at Costco?', 50], [true, 'No, how much?', 45], [false, '$12.99 for 2.5 lb this week', 44], [false, 'That grocery deal is still on!', 12]]
      : [[false, 'How do you keep track of your emergency fund?', 60 * 27], [true, 'I made a goal for it on Ledgerly', 60 * 26], [true, 'Thanks, I set up the savings goal', 60 * 26]];
    const after = Number(config.params?.after ?? 0);
    const messages = lines.map(([mine, body, m], i) => ({ id: i + 1, mine, body, sharedPost: null, createdAt: ago(m) })).filter((x) => x.id > after);
    return ok({ username: demoChat, canMessage: true, messages, hasOlder: false });
  }
  if (/^messages\/with\/[^/]+\/read$/.test(path)) return ok(null);
  if (path === 'people' || path === 'friends' || path === 'messages') return ok([]);
  if (path === 'friends/requests') return ok({ incoming: [], outgoing: [] });
  if (path === 'messages/unread') return ok({ messages: 0, friendRequests: 0 });
  const response = { data: { message: 'This isn’t available in the demo.' }, status: 400, statusText: 'Bad Request', headers: {}, config } as AxiosResponse;
  throw new AxiosError('Not in demo', 'ERR_BAD_REQUEST', config, null, response);
};
