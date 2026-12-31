import { describe, expect, it } from 'vitest';
import { mergeMessages, settleArrived, type Outgoing } from './outbox';
import type { Message } from './socialService';

const msg = (id: number, body: string, mine = true): Message => ({ id, mine, body, sharedPost: null, createdAt: '2026-12-30T20:00:00Z' });
const out = (key: number, body: string, error: string | null = null): Outgoing => ({ key, body, error });

describe('mergeMessages', () => {
  it('shows each message once, in the server’s order', () => {
    const shown = [msg(1, 'hi', false), msg(4, 'sent just now')];
    expect(mergeMessages(shown, [msg(3, 'written before yours arrived', false), msg(4, 'sent just now')]).map((m) => m.id)).toEqual([1, 3, 4]);
  });

  it('keeps the same list when nothing is new, so nothing redraws', () => {
    const shown = [msg(1, 'hi')];
    expect(mergeMessages(shown, [msg(1, 'hi')])).toBe(shown);
  });
});

describe('settleArrived', () => {
  it('drops a message whose answer got lost although it arrived', () => {
    expect(settleArrived([out(1, 'ok', 'We can’t reach the server.')], [msg(9, 'ok')])).toEqual([]);
  });

  it('settles one message per arrival, and never by what a friend wrote', () => {
    expect(settleArrived([out(1, 'ok'), out(2, 'ok')], [msg(9, 'ok')]).map((o) => o.key)).toEqual([2]);
    expect(settleArrived([out(1, 'ok')], [msg(9, 'ok', false)])).toHaveLength(1);
  });
});
