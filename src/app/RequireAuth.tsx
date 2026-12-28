import type { ReactElement } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { isSignedIn } from '@/features/auth/session';

/**
 * Redirects to /login (remembering where the user was headed) when nobody has signed in on this browser.
 * If the session cookie has run out, the first API call refreshes it, or signs the user out when it can't.
 */
export default function RequireAuth({ children }: { children: ReactElement }) {
  const location = useLocation();
  if (!isSignedIn()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}
