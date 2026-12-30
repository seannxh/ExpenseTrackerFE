import { useEffect, useRef, type RefObject } from 'react';

/** Closes a menu on a press outside `inside` or on Escape. Escape stops here, so a form around the menu stays open. */
export function useDismiss(open: boolean, close: (byEscape: boolean) => void, ...inside: RefObject<HTMLElement | null>[]) {
  const latest = useRef({ close, inside });
  latest.current = { close, inside };
  useEffect(() => {
    if (!open) return;
    const press = (e: PointerEvent) => {
      if (!latest.current.inside.some((r) => r.current?.contains(e.target as Node))) latest.current.close(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      latest.current.close(true);
    };
    document.addEventListener('pointerdown', press, true);
    document.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('pointerdown', press, true); document.removeEventListener('keydown', key, true); };
  }, [open]);
}
