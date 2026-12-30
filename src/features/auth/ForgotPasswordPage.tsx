import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, MailCheck, Mail } from 'lucide-react';
import AuthLayout from './AuthLayout';
import { Button, Input } from '@/shared/ui';
import { forgotPassword } from './authService';
import { getApiMessage } from '@/shared/errors';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const emailErr = touched && !EMAIL_RE.test(email) ? 'Enter a valid email address' : '';

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!EMAIL_RE.test(email)) return;
    setLoading(true);
    setError('');
    try {
      await forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(getApiMessage(err, 'We couldn’t send the reset link. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const back = <Link to="/login" className="inline-flex items-center gap-1.5 font-medium text-brand hover:underline"><ArrowLeft className="h-4 w-4" /> Back to sign in</Link>;

  return (
    <AuthLayout title="Reset your password" subtitle="Enter your email and we’ll send you a link to choose a new one." footer={back}>
      {sent ? (
        <div role="status" className="rounded-xl border border-line bg-surface-2/60 p-5 text-center">
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-success-soft text-success"><MailCheck className="h-5 w-5" /></span>
          <p className="mt-4 font-medium">Check your inbox</p>
          <p className="mt-1.5 text-sm text-muted">
            If an account exists for <span className="font-medium text-fg">{email}</span>, a reset link is on its way. It works once and expires in 30 minutes. If you don’t see it, check your spam folder.
          </p>
          <Button variant="secondary" className="mt-5" onClick={() => setSent(false)}>Use a different email</Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Input label="Email" type="email" autoComplete="email" placeholder="you@example.com" autoFocus
            value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => setTouched(true)}
            error={emailErr} left={<Mail className="h-4 w-4" />} />
          {error && <div role="alert" className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2.5 text-sm text-danger">{error}</div>}
          <Button type="submit" size="lg" loading={loading} className="w-full">{loading ? 'Sending…' : 'Send reset link'}</Button>
        </form>
      )}
    </AuthLayout>
  );
}
