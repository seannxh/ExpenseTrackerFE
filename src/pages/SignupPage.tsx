import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, User } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import GoogleButton from '../components/GoogleButton';
import { Button, Input, PasswordInput } from '../components/ui';
import { signup } from '../services/authService';
import { saveDisplayName } from '../lib/session';
import { cn } from '../lib/utils';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 0–4 based on length and character variety. */
const strength = (p: string) => {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p) || p.length >= 14) s++;
  return s;
};
const LABELS = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
const BAR = ['bg-line', 'bg-danger', 'bg-warn', 'bg-brand', 'bg-success'];

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const score = useMemo(() => (password ? Math.max(strength(password), 1) : 0), [password]);

  const errors = {
    name: !name.trim() ? 'Tell us your name' : '',
    email: !EMAIL_RE.test(email) ? 'Enter a valid email address' : '',
    password: password.length < 8 ? 'Use at least 8 characters' : '',
    confirm: confirm !== password ? 'Passwords don’t match' : '',
  };
  const show = (k: keyof typeof errors) => (submitted ? errors[k] : '');

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;
    setLoading(true);
    setError('');
    try {
      await signup({ name: name.trim(), email: email.trim(), password });
      saveDisplayName(name);
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      const status = err?.response?.status;
      setError(
        status === 409
          ? 'An account with this email already exists.'
          : err?.response?.data?.message || 'We couldn’t create your account. Please try again.',
      );
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start tracking your spending in under a minute."
      footer={<>Already have an account? <Link to="/login" className="font-medium text-brand hover:underline">Sign in</Link></>}
    >
      <GoogleButton label="Sign up with Google" />

      <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wide text-muted">
        <span className="h-px flex-1 bg-line" /> or use your email <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input label="Full name" autoComplete="name" placeholder="Jane Doe" value={name}
          onChange={(e) => setName(e.target.value)} error={show('name')} left={<User className="h-4 w-4" />} />
        <Input label="Email" type="email" autoComplete="email" placeholder="you@example.com" value={email}
          onChange={(e) => setEmail(e.target.value)} error={show('email')} left={<Mail className="h-4 w-4" />} />

        <div>
          <PasswordInput label="Password" autoComplete="new-password" placeholder="At least 8 characters"
            value={password} onChange={(e) => setPassword(e.target.value)} error={show('password')} />
          {password && (
            <div className="mt-2" aria-live="polite">
              <div className="flex gap-1.5">
                {[1, 2, 3, 4].map((i) => (
                  <span key={i} className={cn('h-1 flex-1 rounded-full transition-colors', i <= score ? BAR[score] : 'bg-line')} />
                ))}
              </div>
              <p className="mt-1 text-xs text-muted">Strength: {LABELS[score]}</p>
            </div>
          )}
        </div>

        <PasswordInput label="Confirm password" autoComplete="new-password" placeholder="Re-enter your password"
          value={confirm} onChange={(e) => setConfirm(e.target.value)} error={show('confirm')} />

        {error && (
          <div role="alert" className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2.5 text-sm text-danger">
            {error}
          </div>
        )}

        <Button type="submit" size="lg" loading={loading} className="w-full">
          {loading ? 'Creating account…' : 'Create account'}
        </Button>

        <p className="text-center text-xs text-muted">
          By continuing you agree to our Terms and acknowledge our Privacy Policy.
        </p>
      </form>
    </AuthLayout>
  );
}
