/** Splits a sentence into words for the falling animation. Extra spaces are ignored. */
export function splitWords(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

/** Time between one word starting to fall and the next. */
const STEP_MS = 70;

/**
 * Shows a sentence whose words drop in one at a time, like letters landing on a desk.
 * Screen readers get the whole sentence once; people who turn on reduced motion see it at once.
 */
export function FallingWords({ text, startMs = 0 }: { text: string; startMs?: number }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {splitWords(text).map((word, i) => (
          <span key={i} className="word-fall" style={{ animationDelay: `${startMs + i * STEP_MS}ms` }}>
            {word}{' '}
          </span>
        ))}
      </span>
    </>
  );
}
