import { describe, expect, it } from 'vitest';
import { splitWords } from './FallingWords';

describe('splitWords', () => {
  it('keeps punctuation with its word', () => {
    expect(splitWords('Know where your money goes, and what’s worth a second look.'))
      .toEqual(['Know', 'where', 'your', 'money', 'goes,', 'and', 'what’s', 'worth', 'a', 'second', 'look.']);
  });

  it('ignores extra spaces', () => {
    expect(splitWords('  Welcome   back ')).toEqual(['Welcome', 'back']);
  });
});
