import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { isDemoTab } from '@/demo/flag';
import { logoutRemote, signout } from './authService';

/** Signs this device out and goes to the front page. */
export function useSignOut() {
  const navigate = useNavigate();
  return async () => {
    if (isDemoTab) { window.location.assign('/'); return; } // out of the demo, to the real front page
    const confirmed = await logoutRemote();
    signout(); // this device forgets who signed in either way
    navigate('/', { replace: true });
    if (!confirmed) toast.warning('You’re signed out here, but we couldn’t reach the server to confirm it. On a shared computer, sign in and out once more.', { duration: 10000 });
  };
}
