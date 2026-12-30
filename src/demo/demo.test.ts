import { describe, expect, it } from 'vitest';
import type { InternalAxiosRequestConfig } from 'axios';
import { demoAdapter } from './adapter';
import { isDemoLogin, isDemoUsername } from './login';

const call = async (method: string, url: string, data?: object, params?: object) =>
  (await demoAdapter({ method, url, params, data: data && JSON.stringify(data) } as InternalAxiosRequestConfig)).data;
const refused = (method: string, url: string, data?: object) =>
  call(method, url, data).then(() => 'answered', (e) => e.response.data.message as string);

describe('the demo login', () => {
  it('takes only its own username and password', () => {
    expect(isDemoLogin(' Demo ', 'ledgerly')).toBe(true);
    expect(isDemoLogin('demo', 'wrong')).toBe(false);
    expect(isDemoUsername('demo@example.com')).toBe(false); // a real email always goes to the server
  });
});

describe('the demo account', () => {
  it('has something on every page', async () => {
    const rows = await call('get', 'expenses/myexpense');
    expect(new Set(rows.map((r: { date: string }) => r.date.slice(0, 7))).size).toBeGreaterThanOrEqual(5);
    expect(rows.some((r: { kind?: string }) => r.kind === 'REFUND')).toBe(true);
    for (const list of ['budgets', 'goals', 'friends', 'messages', 'alerts/subscriptions', 'assets/history']) expect((await call('get', list)).length, list).toBeGreaterThan(0);
    expect((await call('get', 'deals', undefined, { sort: 'new' })).content.length).toBeGreaterThan(5);
    expect((await call('get', 'deals/saved')).content.length).toBeGreaterThan(0);
    expect((await call('get', 'bank')).connections).toHaveLength(2);
    const worth = await call('get', 'assets');
    expect(worth.netWorth).toBe(worth.owned - worth.owed);
    expect((await call('get', 'assets/history')).at(-1).net).toBe(worth.netWorth);
  });

  it('refuses what would need the server, a bank or a new password', async () => {
    for (const [method, url, data] of [
      ['post', 'bank/link-token'], ['post', '/auth/change-password', { newPassword: 'x' }], ['put', '/auth/update', { email: 'me@example.com' }],
      ['put', '/auth/update', { password: 'x' }], ['delete', '/auth/delete'], ['post', '/auth/forgot-password', {}], ['get', 'deals/review/queue'], ['get', 'anything/else'],
    ] as [string, string, object?][]) expect(await refused(method, url, data), url).toMatch(/demo/i);
  });

  it('keeps friends, messages and deals to made-up people', async () => {
    const { incoming } = await call('get', 'friends/requests');
    await call('post', `friends/requests/${incoming[0].requestId}/accept`);
    expect((await call('get', 'friends')).map((p: { username: string }) => p.username)).toContain(incoming[0].username);
    await call('post', 'messages', { to: 'maya_saves', body: 'Thanks!' });
    expect((await call('get', 'messages/with/maya_saves')).messages.at(-1).body).toBe('Thanks!');
    const [first] = (await call('get', 'deals', undefined, { sort: 'top' })).content;
    expect((await call('put', `deals/${first.id}/vote`, { value: 1 })).score).toBe(first.score + 1);
    await call('post', `deals/${first.id}/block-author`);
    expect((await call('get', 'deals')).content.some((d: { authorUsername: string }) => d.authorUsername === first.authorUsername)).toBe(false);
  });

  it('shows a profile only when both follow each other', async () => {
    const list = (await call('get', 'people/sam_rivera/followers', undefined, { page: 0 }));
    expect(list).toMatchObject({ last: false });
    expect(list.people).toHaveLength(50);
    const them = list.people[5].username;
    expect((await call('get', `people/${them}/showcase`)).visible).toBe(true);
    await call('delete', `people/${them}/follow`);
    expect((await call('get', `people/${them}/showcase`)).visible).toBe(false);
  });
});
