import { describe, expect, it } from 'vitest';
import { changeOverMonth, changeSinceStart, lineFrom, rangeStart } from './netWorthHistory';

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

  it('starts a range no earlier than the day they joined', () => {
    expect(rangeStart('month', '2026-12-30', '2026-02-11')).toBe('2026-11-30');
    expect(rangeStart('year', '2026-12-30', '2026-02-11')).toBe('2026-02-11');
    expect(rangeStart('all', '2026-12-30', '2026-02-11')).toBe('2026-02-11');
  });

  it('draws a flat zero line until the first saved day', () => {
    const line = lineFrom([at('2026-12-29', 500), at('2026-12-30', 520)], '2026-02-11');
    expect(line.map((p) => [p.day, p.net, !!p.drawn])).toEqual([
      ['2026-02-11', 0, true], ['2026-12-28', 0, true], ['2026-12-29', 500, false], ['2026-12-30', 520, false],
    ]);
  });

  it('stays level over missed days, and adds nothing when there is no gap', () => {
    expect(lineFrom([at('2026-12-01', 100), at('2026-12-05', 300)], '2026-12-01').map((p) => [p.day, p.net])).toEqual([
      ['2026-12-01', 100], ['2026-12-04', 100], ['2026-12-05', 300],
    ]);
    expect(lineFrom([at('2026-12-01', 100), at('2026-12-02', 110)], '2026-12-01')).toHaveLength(2);
    expect(lineFrom([], '2026-12-01')).toEqual([]);
  });

  it('starts at the last total, not at zero, when tracking began before the range', () => {
    expect(lineFrom([at('2026-11-01', 100), at('2026-12-05', 300)], '2026-12-01').map((p) => [p.day, p.net])).toEqual([
      ['2026-12-01', 100], ['2026-12-04', 100], ['2026-12-05', 300],
    ]);
  });
});
