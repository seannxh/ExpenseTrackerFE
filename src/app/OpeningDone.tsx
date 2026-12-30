import { useEffect } from 'react';
import { endOpening } from './opening';

/** Sits beside the pages, so it only runs once the first one's code is here and drawn. */
export function OpeningDone() {
  useEffect(() => { void endOpening(); }, []);
  return null;
}
