import { describe, expect, it } from 'vitest';
import { friendlyDate, handle, normalizeUsername, usernameProblem } from './usernames';

describe('usernames', () => {
  it('normalizes like the backend', () => {
    expect(normalizeUsername('  @Sean_Noh ')).toBe('sean_noh');
  });

  it('checks length and characters', () => {
    expect(usernameProblem('abc')).toBeNull();
    expect(usernameProblem('ab')).toMatch(/3 to 20/);
    expect(usernameProblem('a'.repeat(21))).toMatch(/3 to 20/);
    expect(usernameProblem('sean.noh')).toMatch(/letters, numbers and underscores/);
    expect(usernameProblem('séan')).toMatch(/letters, numbers and underscores/);
  });

  it('shows a handle with @', () => {
    expect(handle('sean')).toBe('@sean');
  });

  it('leaves the year off dates this year', () => {
    const now = new Date('2026-12-28T12:00:00');
    expect(friendlyDate('2026-03-03T12:00:00', now)).toBe('Mar 3');
    expect(friendlyDate('2025-03-03T12:00:00', now)).toBe('Mar 3, 2025');
  });
});
