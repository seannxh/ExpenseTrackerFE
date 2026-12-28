import { describe, expect, it } from 'vitest';
import { titleFor } from './pageTitle';

describe('titleFor', () => {
  it('names known pages', () => {
    expect(titleFor('/privacy')).toBe('Privacy Policy · Ledgerly');
    expect(titleFor('/dashboard')).toBe('Overview · Ledgerly');
  });
  it('falls back to the app name', () => {
    expect(titleFor('/nope')).toBe('Ledgerly');
  });
});
