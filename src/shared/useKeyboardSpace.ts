import { useEffect, type RefObject } from 'react';

/**
 * While `on`, keeps two sizes on `box` for its CSS: `--kb`, how much of the screen the phone's keyboard covers, and
 * `--vvh`, the height still visible. On iPhone the page itself doesn't shrink for the keyboard, so nothing else tells.
 */
export function useKeyboardSpace(on: boolean, box: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const view = window.visualViewport;
    if (!on || !view) return;
    const measure = () => {
      const covered = Math.max(0, window.innerHeight - view.height - view.offsetTop);
      box.current?.style.setProperty('--kb', `${covered}px`);
      box.current?.style.setProperty('--vvh', `${view.height}px`);
    };
    measure();
    view.addEventListener('resize', measure);
    view.addEventListener('scroll', measure);
    return () => { view.removeEventListener('resize', measure); view.removeEventListener('scroll', measure); };
  }, [on, box]);
}
