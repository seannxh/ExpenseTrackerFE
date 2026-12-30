import { useEffect, useLayoutEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { preloadApp } from '@/app/preload';
import { arrived, startArriving } from '@/shared/waiting';
import { exchangeOAuthCode } from './authService';

/** Landing route for the Google sign-in redirect: /oauth2/success#code=... (a one-time, one-minute code). */
export default function OAuthSuccess() {
  const navigate = useNavigate();
  const started = useRef(false); // StrictMode runs effects twice in dev, and the code only works once

  // The coin jar screen covers this page from its first moment until the overview has its numbers.
  useLayoutEffect(() => { startArriving('Signing you in', true); preloadApp(); }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const code = new URLSearchParams(window.location.hash.replace(/^#/, '')).get('code');
    // drop the code from the address bar / history immediately
    window.history.replaceState(null, '', window.location.pathname);
    if (!code) {
      arrived();
      navigate('/login', { replace: true });
      return;
    }
    exchangeOAuthCode(code)
      .then(() => navigate('/dashboard', { replace: true }))
      .catch(() => navigate('/login?error=oauth', { replace: true }));
  }, [navigate]);

  return null;
}
