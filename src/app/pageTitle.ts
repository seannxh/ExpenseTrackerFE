import { useEffect } from 'react';

const TITLES: Record<string, string> = {
  '/': 'Know what’s still yours to spend',
  '/dashboard': 'Overview',
  '/transactions': 'Transactions',
  '/deals': 'Deals',
  '/deals/review': 'Review queue',
  '/price-watch': 'Price watch',
  '/settings': 'Settings',
  '/profile': 'Profile',
  '/net-worth': 'Net worth',
  '/login': 'Sign in',
  '/signup': 'Create your account',
  '/forgot-password': 'Reset your password',
  '/reset-password': 'Choose a new password',
  '/privacy': 'Privacy Policy',
  '/terms': 'Terms of Service',
  '/about': 'About',
};

/** "Overview · Ledgerly" in the browser tab, so each page can be told apart. */
export function titleFor(pathname: string) {
  const page = TITLES[pathname];
  return page ? `${page} · Ledgerly` : 'Ledgerly';
}

export function usePageTitle(pathname: string) {
  useEffect(() => { document.title = titleFor(pathname); }, [pathname]);
}
