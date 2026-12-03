import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { setAuthToken, setRefreshToken } from '../services/authService';

/** Landing route for the Google OAuth redirect: /oauth2/success#token=...&refreshToken=... */
export default function OAuthSuccess() {
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const token = params.get('token');
    const refresh = params.get('refreshToken');
    // drop the tokens from the address bar / history immediately
    window.history.replaceState(null, '', window.location.pathname);
    if (token) {
      setAuthToken(token);
      setRefreshToken(refresh);
      navigate('/dashboard', { replace: true });
    } else {
      navigate('/login', { replace: true });
    }
  }, [navigate]);

  return (
    <div className="grid h-full place-items-center">
      <div className="flex items-center gap-3 text-muted">
        <Loader2 className="h-5 w-5 animate-spin" /> Signing you in…
      </div>
    </div>
  );
}
