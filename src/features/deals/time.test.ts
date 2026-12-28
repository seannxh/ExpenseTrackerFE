import { describe, expect, it } from 'vitest';
import { nextVote, optimisticScore, safeLink, timeAgo } from './time';

describe('timeAgo', () => {
  const now = new Date('2026-12-28T12:00:00Z');
  it('reads like a social post', () => {
    expect(timeAgo('2026-12-28T11:59:30Z', now)).toBe('now');
    expect(timeAgo('2026-12-28T11:55:00Z', now)).toBe('5m');
    expect(timeAgo('2026-12-28T09:00:00Z', now)).toBe('3h');
    expect(timeAgo('2026-12-26T12:00:00Z', now)).toBe('2d');
    expect(timeAgo('2026-12-01T12:00:00Z', now)).toBe('Dec 1');
    expect(timeAgo('2025-06-01T12:00:00Z', now)).toBe('Jun 1, 2025');
  });
});

describe('votes', () => {
  it('toggles and switches', () => {
    expect(nextVote(0, 1)).toBe(1);
    expect(nextVote(1, 1)).toBe(0);
    expect(nextVote(1, -1)).toBe(-1);
    expect(optimisticScore(4, 1, -1)).toBe(2);
    expect(optimisticScore(4, 0, 1)).toBe(5);
  });
});

describe('safeLink', () => {
  it('keeps only web links', () => {
    expect(safeLink('https://example.com/sale')).toBe('https://example.com/sale');
    expect(safeLink('javascript:alert(1)')).toBeNull();
    expect(safeLink('not a url')).toBeNull();
    expect(safeLink(null)).toBeNull();
  });
});
