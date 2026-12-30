import type { MouseEvent } from 'react';
import { toast } from 'sonner';
import { getApiMessage } from '@/shared/errors';
import { startWait } from '@/shared/waiting';
import { wakeServer } from './authService';
import { backendOrigin } from './session';
import { isDemo } from '@/demo/flag';

/** Google's page can take a moment to open. If it never does, give the sign-in page back. */
const GIVE_UP_MS = 30_000;

const goToGoogle = async (e: MouseEvent<HTMLAnchorElement>) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // opening it in a new tab works as usual
  e.preventDefault();
  const { href } = e.currentTarget;
  const end = startWait('Taking you to Google');
  try {
    await wakeServer();
    window.location.assign(href);
    setTimeout(end, GIVE_UP_MS);
    window.addEventListener('pageshow', end, { once: true }); // Back from Google can restore this page as it was
  } catch (err) {
    end();
    toast.error(getApiMessage(err, 'We couldn’t reach Google sign-in. Please try again.'));
  }
};

/** Starts the backend's Google OAuth flow; the backend redirects back to /oauth2/success with tokens. */
export default function GoogleButton({ label }: { label: string }) {
  if (isDemo) return null; // no backend to sign in with
  return (
    <a
      href={`${backendOrigin()}/oauth2/authorization/google`}
      onClick={goToGoogle}
      className="inline-flex h-11 w-full items-center justify-center gap-3 rounded-md border border-line bg-surface text-sm font-medium transition-colors hover:bg-surface-2"
    >
      <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
        <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.2 5.5-4.7 7.2l7.6 5.9c4.4-4.1 6.9-10.1 6.9-17.6z" />
        <path fill="#FBBC05" d="M10.5 28.7c-.5-1.5-.8-3.1-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z" />
        <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
      </svg>
      {label}
    </a>
  );
}
