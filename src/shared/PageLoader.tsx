import { useEffect, useState, useSyncExternalStore } from 'react';
import { LogoMark } from './Logo';
import { cn } from './utils';
import { currentWait, subscribe } from './waiting';

/** How long a load can take before a loader shows. Fast ones never flash it. */
const SHOW_AFTER_MS = 400;
/** A page's code and its numbers load one after the other: the second loader carries on where the first one stopped. */
const CARRY_ON_MS = 200;

let showingUntil = 0;

/** The first loader is drawn by index.html, and is still there while React works out its first screen. */
const bootShowing = () => {
  const boot = document.getElementById('boot');
  return boot !== null && getComputedStyle(boot).opacity !== '0';
};

/** True once a wait is long enough to notice. False while the coin jar screen is up, so there is only ever one. */
function useNoticeable(startNow = false) {
  const [late, setLate] = useState(startNow);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), SHOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  const covered = useSyncExternalStore(subscribe, () => currentWait().title !== null);
  return late && !covered;
}

/**
 * Ledgerly's loader for a whole page, shown while its code or its first numbers are on the way: the mark, the
 * wordmark and a thin wood bar. It holds the page's height from the start. index.html has a copy for the moment
 * before any script is here.
 */
export function PageLoader({ fullScreen = false }: { fullScreen?: boolean }) {
  const [carryOn] = useState(() => Date.now() < showingUntil || bootShowing());
  const visible = useNoticeable(carryOn);

  useEffect(() => {
    if (!visible) return;
    showingUntil = Infinity;
    return () => { showingUntil = Date.now() + CARRY_ON_MS; };
  }, [visible]);

  return (
    <div role="status" aria-label="Loading" className={cn('grid place-items-center', fullScreen ? 'min-h-dvh' : 'min-h-[60vh]')}>
      {visible && (
        <div className={cn('flex flex-col items-center gap-3', !carryOn && 'anim-fade')}>
          <LogoMark className="loader-hop h-12 w-12" />
          <span className="loader-mark text-3xl font-extrabold tracking-tight text-brand" translate="no">Ledgerly</span>
          <span className="loader-track" aria-hidden />
        </div>
      )}
    </div>
  );
}

/** The same loader, small, for one part of a page. It keeps its place from the start, so nothing jumps. */
export function Loading({ label = 'Loading', className }: { label?: string; className?: string }) {
  const visible = useNoticeable();
  return (
    <div role="status" aria-label={label} className={cn('grid min-h-24 place-items-center', className)}>
      {visible && (
        <div className="anim-fade flex flex-col items-center gap-3">
          <LogoMark className="loader-hop h-8 w-8" />
          <span className="loader-track" aria-hidden />
        </div>
      )}
    </div>
  );
}
