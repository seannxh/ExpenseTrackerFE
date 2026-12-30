import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLoader } from '@/shared/PageLoader';
import { exchangeOAuthCode } from './authService';

/** Landing route for the Google sign-in redirect: /oauth2/success#code=... (a one-time, one-minute code). */
export default function OAuthSuccess() {
  const navigate = useNavigate();
  const started = useRef(false); // StrictMode runs effects twice in dev, and the code only works once

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const code = new URLSearchParams(window.location.hash.replace(/^#/, '')).get('code');
    // drop the code from the address bar / history immediately
    window.history.replaceState(null, '', window.location.pathname);
    if (!code) {
      navigate('/login', { replace: true });
      return;
    }
    exchangeOAuthCode(code)
      .then(() => navigate('/dashboard', { replace: true }))
      .catch(() => navigate('/login?error=oauth', { replace: true }));
  }, [navigate]);

  return <PageLoader fullScreen />;
}
