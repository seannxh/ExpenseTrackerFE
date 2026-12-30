const quietly = (code: Promise<unknown>) => { code.catch(() => { /* asked for again when it's needed */ }); };

/** Fetches the signed-in app's code ahead of time, frame and overview side by side, so neither waits for the other. */
export const preloadApp = () => {
  quietly(import('./AppShell'));
  quietly(import('@/features/overview/OverviewPage'));
};

/** Once the first page has settled, fetches the rest of the menu, so a tap opens its page without a trip to the network. */
export const preloadPages = () => {
  const timer = setTimeout(() => {
    quietly(import('@/features/expenses/TransactionsPage'));
    quietly(import('@/features/deals/DealsPage'));
    quietly(import('@/features/profile/ProfilePage'));
    quietly(import('@/features/social/FriendsPage'));
    quietly(import('@/features/social/MessagesPage'));
    quietly(import('@/features/profile/NetWorthPage'));
    quietly(import('@/features/settings/SettingsPage'));
  }, 1500);
  return () => clearTimeout(timer);
};
