import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import AuthLayout from '../components/AuthLayout';
import PasswordRules, { isStrongPassword } from '../components/PasswordRules';
import { Button, PasswordInput } from '../components/ui';
import { resetPassword } from '../services/authService';
import { getApiMessage } from '../lib/errors';

export default function ResetPasswordPage() {
  const token = useSearchParams()[0].get('token') ?? '';
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const errors = {
    password: !isStrongPassword(password) ? 'Password doesn’t meet the requirements' : '',
    confirm: confirm !== password ? 'Passwords don’t match' : '',
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (errors.password || errors.confirm) return;
    setLoading(true);
    setError('');
    try {
      await resetPassword(token, password);
      toast.success('Password updated. Sign in with your new password.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(getApiMessage(err, 'We couldn’t reset your password. Please request a new link.'));
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <AuthLayout title="Link not valid" subtitle="This reset link is missing its token."
        footer={<Link to="/login" className="font-medium text-brand hover:underline">Back to sign in</Link>}>
        <Link to="/forgot-password"><Button size="lg" className="w-full">Request a new link</Button></Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Choose a new password" subtitle="Pick something strong you haven’t used elsewhere."
      footer={<Link to="/login" className="font-medium text-brand hover:underline">Back to sign in</Link>}>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div>
          <PasswordInput label="New password" autoComplete="new-password" autoFocus value={password}
            onChange={(e) => setPassword(e.target.value)} error={submitted ? errors.password : ''} />
          <PasswordRules password={password} />
        </div>
        <PasswordInput label="Confirm new password" autoComplete="new-password" value={confirm}
          onChange={(e) => setConfirm(e.target.value)} error={submitted ? errors.confirm : ''} />

        {error && (
          <div role="alert" className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2.5 text-sm text-danger">
            {error} <Link to="/forgot-password" className="font-medium underline">Request a new link</Link>
          </div>
        )}
        <Button type="submit" size="lg" loading={loading} className="w-full">{loading ? 'Updating…' : 'Update password'}</Button>
      </form>
    </AuthLayout>
  );
}
