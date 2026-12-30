import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { CoinJarArt } from './Illustrations';
import { cn } from './utils';
import { currentWait, subscribe } from './waiting';

/** Quick answers never flash the screen; once it shows, it stays long enough to read. */
const SHOW_AFTER_MS = 600;
const SHOW_AT_LEAST_MS = 500;
const LINGER_MS = 150; // bridges the gap between two requests of the same action
const EXPLAIN_AFTER_MS = 2500;

/**
 * Ledgerly's loading screen, for every button that waits on the server. The page underneath stays as it was, so
 * nothing typed is lost and a failed attempt lands back on it. Presses are held from the first moment, so an
 * impatient second click can't send anything twice.
 */
export function WaitScreen() {
  const { title, atOnce, waking } = useSyncExternalStore(subscribe, currentWait);
  const [shown, setShown] = useState<string | null>(null);
  const [long, setLong] = useState(false);
  const since = useRef(0);
  const visible = shown !== null;
  const waiting = title !== null;

  useEffect(() => {
    if (title) {
      const timer = setTimeout(() => {
        if (!visible) since.current = Date.now();
        setShown(title);
      }, visible || atOnce ? 0 : SHOW_AFTER_MS);
      return () => clearTimeout(timer);
    }
    if (!visible) return;
    const timer = setTimeout(() => setShown(null), Math.max(LINGER_MS, SHOW_AT_LEAST_MS - (Date.now() - since.current)));
    return () => clearTimeout(timer);
  }, [title, atOnce, visible]);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => setLong(true), EXPLAIN_AFTER_MS);
    return () => { clearTimeout(timer); setLong(false); };
  }, [visible]);

  // Hold the keyboard too: no second press of a button, and Escape can't close a half-filled form.
  useEffect(() => {
    if (!waiting) return;
    const hold = (e: KeyboardEvent) => {
      const press = (e.key === 'Enter' || e.key === ' ') && e.target instanceof Element && e.target.closest('button, a');
      if (e.key !== 'Escape' && !press) return;
      e.stopPropagation();
      e.preventDefault();
    };
    window.addEventListener('keydown', hold, true);
    return () => window.removeEventListener('keydown', hold, true);
  }, [waiting]);

  // Once the screen covers the page, nothing under it can be reached. Afterwards, focus goes back where it was.
  useEffect(() => {
    if (!visible || !waiting) return;
    const page = document.getElementById('root');
    const focused = document.activeElement;
    page?.toggleAttribute('inert', true);
    return () => {
      page?.toggleAttribute('inert', false);
      requestAnimationFrame(() => {
        if (focused instanceof HTMLElement && focused.isConnected && document.activeElement === document.body) focused.focus({ preventScroll: true });
      });
    };
  }, [visible, waiting]);

  return createPortal(
    <div role="status" className={cn('fixed inset-0 z-[90]', visible ? 'anim-fade grid place-items-center bg-bg/95 p-6' : waiting ? 'cursor-progress' : 'hidden')}>
      {visible && (
        <div className="hero wait-card flex w-full max-w-sm flex-col items-center rounded-xl px-8 pb-10 pt-8 text-center shadow-2xl">
          <CoinJarArt className="h-32 w-auto" />
          <p className="mt-6 text-2xl font-extrabold tracking-tight">{shown}</p>
          <span className="loader-track mt-5" aria-hidden />
          <p className="mt-5 min-h-10 text-sm text-muted">
            {long && (waking
              ? 'The server was asleep. Waking it up can take a minute or two.'
              : 'Still working on it. This one is taking a little longer.')}
          </p>
        </div>
      )}
    </div>,
    document.body,
  );
}
