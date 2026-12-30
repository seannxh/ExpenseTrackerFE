import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, User } from 'lucide-react';
import { preloadApp } from '@/app/preload';
import AuthLayout from './AuthLayout';
import GoogleButton from './GoogleButton';
import PasswordRules, { isStrongPassword } from './PasswordRules';
import { Button, Input, PasswordInput } from '@/shared/ui';
import { signup } from './authService';
import { saveDisplayName } from './session';
import { getApiMessage, getFieldErrors } from '@/shared/errors';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [serverFields, setServerFields] = useState<Record<string, string>>({});
  const navigate = useNavigate();
  useEffect(preloadApp, []); // while they type

  const errors: Record<string, string> = {
    name: name.trim().length < 2 ? 'Enter your name (at least 2 characters)' : '',
    email: !EMAIL_RE.test(email) ? 'Enter a valid email address' : '',
    password: !isStrongPassword(password) ? 'Password doesn’t meet the requirements' : '',
    confirm: confirm !== password ? 'Passwords don’t match' : '',
  };
  const show = (k: string) => (submitted ? errors[k] : '') || serverFields[k] || '';

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setServerFields({});
    if (Object.values(errors).some(Boolean)) return;
    setLoading(true);
    setError('');
    try {
      await signup({ name: name.trim(), email: email.trim(), password });
      saveDisplayName(name);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const fields = getFieldErrors(err);
      setServerFields(fields);
      // field-level messages are shown under their inputs; otherwise show the general message
      setError(Object.keys(fields).length ? '' : getApiMessage(err, 'We couldn’t create your account. Please try again.'));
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

      <div className="my-6 flex items-center gap-3 text-sm text-muted">
        <span className="h-px flex-1 bg-line" /> or use your email <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input label="Full name" autoComplete="name" placeholder="Jane Doe" value={name}
          onChange={(e) => setName(e.target.value)} error={show('name')} left={<User className="h-4 w-4" />} />
        <Input label="Email" type="email" autoComplete="email" placeholder="you@example.com" value={email}
          onChange={(e) => setEmail(e.target.value)} error={show('email')} left={<Mail className="h-4 w-4" />} />

        <div>
          <PasswordInput label="Password" autoComplete="new-password" placeholder="Create a password"
            value={password} onChange={(e) => setPassword(e.target.value)} error={show('password')} />
          <PasswordRules password={password} />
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
          By continuing you agree to our <Link to="/terms" className="underline hover:text-fg">Terms</Link> and acknowledge our{' '}
          <Link to="/privacy" className="underline hover:text-fg">Privacy Policy</Link>.
        </p>
      </form>
    </AuthLayout>
  );
}
