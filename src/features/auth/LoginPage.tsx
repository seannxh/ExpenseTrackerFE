import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { getApiMessage } from '@/shared/errors';
import { Mail } from 'lucide-react';
import { preloadApp } from '@/app/preload';
import AuthLayout from './AuthLayout';
import GoogleButton from './GoogleButton';
import { Button, Input, PasswordInput } from '@/shared/ui';
import { isDemo } from '@/demo/flag';
import { DEMO_LOGIN, isDemoLogin, isDemoUsername, openDemo } from '@/demo/login';
import { login } from './authService';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({ email: false, password: false });
  const [loading, setLoading] = useState(false);
  const oauthFailed = useSearchParams()[0].get('error') === 'oauth';
  const [error, setError] = useState(oauthFailed ? 'Google sign-in didn’t complete. Please try again.' : '');
  const navigate = useNavigate();
  useEffect(preloadApp, []); // while they type
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/dashboard';

  const emailErr = touched.email && !EMAIL_RE.test(email) && !isDemoUsername(email) ? 'Enter a valid email address' : '';
  const passErr = touched.password && !password ? 'Enter your password' : '';

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (isDemoUsername(email) && password) {
      if (isDemoLogin(email, password)) openDemo();
      else setError(`The demo’s password is “${DEMO_LOGIN.password}”.`);
      return;
    }
    if (!EMAIL_RE.test(email) || !password) return;
    setLoading(true);
    setError('');
    try {
      await login({ email: email.trim(), password });
      navigate(from, { replace: true });
    } catch (err) {
      setError(getApiMessage(err, 'We couldn’t sign you in. Please try again.'));
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to pick up where you left off."
      footer={<>New to Ledgerly? <Link to="/signup" className="font-medium text-brand hover:underline">Create an account</Link></>}
    >
      <GoogleButton label="Continue with Google" />

      {!isDemo && <div className="my-6 flex items-center gap-3 text-sm text-muted">
        <span className="h-px flex-1 bg-line" /> or sign in with email <span className="h-px flex-1 bg-line" />
      </div>}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input
          label="Email" type="email" autoComplete="email" placeholder="you@example.com"
          value={email} onChange={(e) => setEmail(e.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, email: true }))}
          error={emailErr} left={<Mail className="h-4 w-4" />}
        />
        <div>
          <PasswordInput
            label="Password" autoComplete="current-password" placeholder="Your password"
            value={password} onChange={(e) => setPassword(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, password: true }))}
            error={passErr}
          />
          <div className="mt-2 text-right">
            <Link to="/forgot-password" className="text-xs font-medium text-brand hover:underline">Forgot password?</Link>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2.5 text-sm text-danger">
            {error}
          </div>
        )}

        <Button type="submit" size="lg" loading={loading} className="w-full">
          {loading ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <section aria-label="Demo login" className="mt-6 rounded-lg border border-line bg-surface-2 p-4">
        <p className="font-semibold">Just looking around?</p>
        <p className="mt-1 text-pretty text-sm text-muted">
          Use <strong className="text-fg">{DEMO_LOGIN.username}</strong> as the email and <strong className="text-fg">{DEMO_LOGIN.password}</strong> as the password, or go straight in. It’s all sample data.
        </p>
        <Button type="button" variant="secondary" onClick={openDemo} className="mt-3 w-full">Try the demo</Button>
      </section>
    </AuthLayout>
  );
}
