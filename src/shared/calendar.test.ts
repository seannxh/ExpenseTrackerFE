import { describe, expect, it } from 'vitest';
import { addMonths, calendarDays, dayAfterKey } from './calendar';

describe('calendar', () => {
  it('shows six whole weeks from a Sunday', () => {
    const days = calendarDays('2026-12');
    expect(days).toHaveLength(42);
    expect(days[0]).toBe('2026-11-29');
    expect(days[2]).toBe('2026-12-01');
    expect(days[41]).toBe('2027-01-09');
  });

  it('keeps the day inside a shorter month', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2026-01-15', -1)).toBe('2025-12-15');
    expect(addMonths('2028-02-29', 12)).toBe('2029-02-28');
  });

  it('moves with the keyboard, across months and clock changes', () => {
    expect(dayAfterKey('2026-12-31', 'ArrowRight')).toBe('2027-01-01');
    expect(dayAfterKey('2026-03-08', 'ArrowDown')).toBe('2026-03-15');
    expect(dayAfterKey('2026-12-30', 'Home')).toBe('2026-12-27');
    expect(dayAfterKey('2026-12-30', 'End')).toBe('2027-01-02');
    expect(dayAfterKey('2026-12-30', 'a')).toBeNull();
  });
});
