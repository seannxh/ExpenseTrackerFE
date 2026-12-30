import { useEffect, useState, useSyncExternalStore } from 'react';
import { LogoMark } from './Logo';
import { currentWait, subscribe } from './waiting';

/** How long a page can take before the loader shows. Fast pages never flash it. */
const SHOW_AFTER_MS = 300;

/**
 * Shown while a page's code is still downloading (the Suspense fallback in App and AppShell).
 * It stays out of the way while the coin jar screen is up, so there is only ever one.
 * It waits SHOW_AFTER_MS first, then fades in the Ledgerly mark and wordmark with a thin wood bar under it.
 */
export function PageLoader({ fullScreen = false }: { fullScreen?: boolean }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), SHOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  const covered = useSyncExternalStore(subscribe, () => currentWait().title !== null);

  if (!visible || covered) return null;

  return (
    <div role="status" aria-label="Loading" className={`anim-fade grid place-items-center ${fullScreen ? 'min-h-dvh' : 'min-h-[50vh]'}`}>
      <div className="flex flex-col items-center gap-3">
        <LogoMark className="loader-hop h-12 w-12" />
        <span className="loader-mark text-3xl font-extrabold tracking-tight text-brand" translate="no">Ledgerly</span>
        <span className="loader-track" aria-hidden />
      </div>
    </div>
  );
}
