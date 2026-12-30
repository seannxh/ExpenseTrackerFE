/** Fetches the signed-in app's code ahead of time, frame and overview side by side, so neither waits for the other. */
export const preloadApp = () => {
  import('./AppShell').catch(() => { /* asked for again when it's needed */ });
  import('@/features/overview/OverviewPage').catch(() => { /* same */ });
};
