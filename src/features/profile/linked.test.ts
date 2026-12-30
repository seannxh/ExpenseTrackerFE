import { describe, expect, it } from 'vitest';
import { lastUpdated, whenUpdated } from './linked';

const login = (balancesAt: string | null, needsLogin = false) => ({ id: 1, name: 'Bank', needsLogin, lastSyncedAt: null, balancesAt });

describe('linked accounts', () => {
  it('goes by the login read longest ago', () => {
    expect(lastUpdated([login('2026-12-30T06:00:00Z'), login('2026-12-29T06:00:00Z')])).toBe('2026-12-29T06:00:00Z');
  });

  it('leaves out logins that need signing in, or were never read', () => {
    expect(lastUpdated([login('2026-12-01T06:00:00Z', true), login(null), login('2026-12-30T06:00:00Z')])).toBe('2026-12-30T06:00:00Z');
    expect(lastUpdated([])).toBeNull();
  });

  it('names the day only when it is not today', () => {
    const now = new Date(2026, 11, 30, 12);
    expect(whenUpdated(new Date(2026, 11, 30, 0, 31).toISOString(), now)).toMatch(/^12:31\sAM$/);
    expect(whenUpdated(new Date(2026, 11, 29, 23, 45).toISOString(), now)).toMatch(/^Dec 29, 11:45\sPM$/);
  });
});
