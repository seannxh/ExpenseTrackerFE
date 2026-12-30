/** Long enough to see the coin land, even when the page is ready at once. */
const SHOW_AT_LEAST_MS = 1300;
const SHOW_AT_LEAST_STILL_MS = 700; // reduced motion: nothing to watch
const WAIT_FOR_FONTS_MS = 800;
const FADE_MS = 350; // the same as in index.html

const pause = (ms: number) => new Promise<void>(done => setTimeout(done, Math.max(0, ms)));

/** Chrome can load a typed address before Enter is pressed, and a new tab can open in the background. */
const seen = () => new Promise<void>(done => {
  if (document.visibilityState === 'visible') return done();
  const check = () => {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', check);
    done();
  };
  document.addEventListener('visibilitychange', check);
});

/** Fades out the opening screen that index.html draws, once the first page is ready under it. */
export async function endOpening() {
  const page = document.documentElement;
  const splash = document.getElementById('splash');
  if (!splash) return;
  if (!page.classList.contains('opening')) return splash.remove();

  let from = performance.getEntriesByType('paint')[0]?.startTime ?? 0;
  if (document.visibilityState !== 'visible') {
    await seen();
    from = performance.now();
    splash.getAnimations({ subtree: true }).forEach(a => { a.currentTime = 0; });
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  await Promise.all([
    pause(from + (still ? SHOW_AT_LEAST_STILL_MS : SHOW_AT_LEAST_MS) - performance.now()),
    Promise.race([document.fonts.ready, pause(WAIT_FOR_FONTS_MS)]),
  ]);
  page.classList.replace('opening', 'opened');
  await pause(FADE_MS);
  splash.remove();
  page.classList.remove('opened');
}
