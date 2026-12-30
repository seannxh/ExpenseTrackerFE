import { describe, expect, it } from 'vitest';
import { changeOverMonth, changeSinceStart, inRange } from './netWorthHistory';

const at = (day: string, net: number) => ({ day, net, owned: net, owed: 0 });
const kept = [at('2026-10-01', 100), at('2026-11-20', 250), at('2026-11-30', 300), at('2026-12-30', 450)];

describe('net worth history', () => {
  it('compares the last saved day with the first', () => {
    expect(changeSinceStart(kept)).toBe(350);
    expect(changeSinceStart([kept[0]])).toBeNull();
    expect(changeSinceStart([])).toBeNull();
  });

  it('compares with a month ago, or the last day saved before that', () => {
    expect(changeOverMonth(kept)).toBe(150);
    expect(changeOverMonth([kept[1], kept[3]])).toBe(200);
  });

  it('says nothing about a month it has not kept', () => {
    expect(changeOverMonth([at('2026-12-10', 1), at('2026-12-30', 2)])).toBeNull();
    expect(changeOverMonth([])).toBeNull();
  });

  it('keeps only the days in the range', () => {
    expect(inRange(kept, 'month', '2026-12-30').map((p) => p.day)).toEqual(['2026-11-30', '2026-12-30']);
    expect(inRange(kept, 'all', '2026-12-30')).toHaveLength(4);
  });
});
