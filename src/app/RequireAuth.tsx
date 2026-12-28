import type { ReactElement } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { isTokenExpired } from '@/features/auth/session';

/** Redirects to /login (remembering where the user was headed) when there is no valid token. */
export default function RequireAuth({ children }: { children: ReactElement }) {
  const location = useLocation();
  const token = localStorage.getItem('token');
  const refresh = localStorage.getItem('refreshToken');

  // An expired access token is fine if we can still refresh it (the axios interceptor handles that).
  if (!token || (isTokenExpired(token) && !refresh)) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}
