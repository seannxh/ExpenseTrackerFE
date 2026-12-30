import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { DollarSign, LogOut, Moon, Sun } from 'lucide-react';
import { Button, Card, ConfirmDialog, Input, PasswordInput } from '@/shared/ui';
import PasswordRules, { isStrongPassword } from '@/features/auth/PasswordRules';
import { useExpenses } from '@/features/expenses/expenses-context';
import BankSection from '@/features/bank/BankSection';
import UsernameSection from '@/features/social/UsernameSection';
import AlertsSection from '@/features/alerts/AlertsSection';
import PrivacySection from '@/features/profile/PrivacySection';
import { PageLoader } from '@/shared/PageLoader';
import { useProfile } from './profile';
import { getApiMessage, getFieldErrors } from '@/shared/errors';
import { changePassword, deleteUser, logoutRemote, signout, updateUser } from '@/features/auth/authService';
import { useSignOut } from '@/features/auth/useSignOut';
import { useTheme } from '@/app/theme';
import { storage } from '@/shared/storage';
import { formatMoney, initials } from '@/shared/utils';

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <Card className="p-6">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mb-5 mt-0.5 text-sm text-muted">{description}</p>
      {children}
    </Card>
  );
}

function ProfileSection() {
  const { profile, name, email, patch } = useProfile();
  const [draft, setDraft] = useState(name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const dirty = draft.trim() !== name && draft.trim().length >= 2;

  // the profile loads after first render: keep the field in step with the saved name
  useEffect(() => setDraft(name), [name]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await updateUser({ name: draft.trim() });
      patch({ name: draft.trim() });
      try { storage().setItem('displayName', draft.trim()); } catch { /* ignore */ }
      toast.success('Profile updated');
    } catch (err) {
      setError(getFieldErrors(err).name || getApiMessage(err, 'Couldn’t update your profile.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section title="Profile" description="Only you see your name and email. Other people see your @username.">
      <div className="mb-5 flex items-center gap-4">
        {profile?.avatarUrl ? (
          <img src={profile.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-14 w-14 rounded-full object-cover" />
        ) : (
          <span className="grid h-14 w-14 place-items-center rounded-full bg-brand text-lg font-semibold text-brand-fg">{initials(name)}</span>
        )}
        <div className="min-w-0">
          <p className="truncate font-medium">{email}</p>
          {profile?.createdAt && (
            <p className="text-xs text-muted">Member since {new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
          )}
        </div>
      </div>
      <form onSubmit={onSubmit} className="flex flex-col gap-4 sm:flex-row sm:items-start sm:[&>button]:mt-[26px]">
        <div className="flex-1"><Input label="Full name" value={draft} onChange={(e) => setDraft(e.target.value)} error={error} /></div>
        <Button type="submit" loading={saving} disabled={!dirty}>Save name</Button>
      </form>
    </Section>
  );
}

function TakeHomeSection() {
  const { takeHome, setTakeHome } = useExpenses();
  const [draft, setDraft] = useState(takeHome ? String(takeHome) : '');
  useEffect(() => setDraft(takeHome ? String(takeHome) : ''), [takeHome]);
  const n = Number(draft);
  const valid = draft === '' || (Number.isFinite(n) && n >= 0 && n <= 10_000_000);

  return (
    <Section title="Monthly take-home" description="Used to show how much you have left each month. Saved to your account.">
      <form onSubmit={(e) => { e.preventDefault(); if (valid) setTakeHome(draft === '' ? 0 : n); }} className="flex flex-col gap-4 sm:flex-row sm:items-start sm:[&>button]:mt-[26px]">
        <div className="flex-1">
          <Input label="Amount per month" inputMode="decimal" placeholder="e.g. 4000" value={draft} onChange={(e) => setDraft(e.target.value)}
            left={<DollarSign className="h-4 w-4" />} error={valid ? '' : 'Enter an amount between 0 and 10,000,000'}
            hint={takeHome > 0 ? `Currently ${formatMoney(takeHome)}` : 'Not set yet'} />
        </div>
        <Button type="submit" disabled={!valid || Number(draft || 0) === takeHome}>Save amount</Button>
      </form>
    </Section>
  );
}

function AppearanceSection() {
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  return (
    <Section title="Appearance" description="Light or dark, on every device where you sign in.">
      <Button variant="secondary" onClick={toggle}>{dark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />} {dark ? 'Switch to light mode' : 'Switch to dark mode'}</Button>
    </Section>
  );
}

function PasswordSection() {
  const { profile } = useProfile();
  const navigate = useNavigate();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (profile?.oauthUser) {
    return (
      <Section title="Password" description="You sign in with Google, so there’s no password to manage here.">
        <p className="text-sm text-muted">Manage your password and security from your Google account.</p>
      </Section>
    );
  }

  const errors = {
    current: !current ? 'Enter your current password' : '',
    next: !isStrongPassword(next) ? 'Password doesn’t meet the requirements' : next === current ? 'Choose a different password' : '',
    confirm: confirm !== next ? 'Passwords don’t match' : '',
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;
    setSaving(true);
    setError('');
    try {
      await changePassword(current, next);
      // The server signs out every session, this one included, so send the user to sign in again.
      signout();
      toast.success('Password changed. Please sign in with your new password.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(getApiMessage(err, 'Couldn’t change your password.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section title="Password" description="Changing it signs you out everywhere, including here.">
      <form onSubmit={onSubmit} className="max-w-md space-y-4" noValidate>
        <PasswordInput label="Current password" autoComplete="current-password" value={current}
          onChange={(e) => setCurrent(e.target.value)} error={submitted ? errors.current : ''} />
        <div>
          <PasswordInput label="New password" autoComplete="new-password" value={next}
            onChange={(e) => setNext(e.target.value)} error={submitted ? errors.next : ''} />
          <PasswordRules password={next} />
        </div>
        <PasswordInput label="Confirm new password" autoComplete="new-password" value={confirm}
          onChange={(e) => setConfirm(e.target.value)} error={submitted ? errors.confirm : ''} />
        {error && <div role="alert" className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2.5 text-sm text-danger">{error}</div>}
        <Button type="submit" loading={saving}>Update password</Button>
      </form>
    </Section>
  );
}

function SessionSection() {
  const navigate = useNavigate();
  const signOutHere = useSignOut();
  const [busy, setBusy] = useState(false);

  const signOutEverywhere = async () => {
    setBusy(true);
    if (!(await logoutRemote(true))) {
      toast.error('We couldn’t sign out your devices. Please try again.');
      setBusy(false);
      return;
    }
    signout();
    navigate('/', { replace: true });
  };

  return (
    <Section title="Sessions" description="Sign out here, or on every device where you’re logged in.">
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" disabled={busy} onClick={signOutHere}><LogOut className="h-4 w-4" aria-hidden /> Sign out</Button>
        <Button variant="secondary" loading={busy} onClick={signOutEverywhere}>Sign out of all devices</Button>
      </div>
    </Section>
  );
}

function DangerSection() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try {
      await deleteUser();
      signout();
      toast.success('Your account was deleted.');
      navigate('/signup', { replace: true });
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t delete your account. Please try again.'));
      setBusy(false);
      setOpen(false);
    }
  };

  return (
    <Card className="border-danger/30 p-6">
      <h2 className="text-base font-semibold text-danger">Delete account</h2>
      <p className="mb-5 mt-0.5 text-sm text-muted">Permanently removes your account, every expense, your @username, friends and messages. This can’t be undone.</p>
      <Button variant="danger" onClick={() => setOpen(true)}>Delete my account</Button>
      <ConfirmDialog open={open} title="Delete your account?" confirmLabel="Delete account" loading={busy}
        message="Your profile, expenses, friends and messages will be permanently deleted. Chats you were in are deleted for the other person too." onConfirm={remove} onCancel={() => setOpen(false)} />
    </Card>
  );
}

export default function SettingsPage() {
  const { loading } = useProfile();
  if (loading) return <PageLoader />;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted">Manage your profile, budget, alerts and security.</p>
      </div>
      <ProfileSection />
      <UsernameSection />
      <TakeHomeSection />
      <AppearanceSection />
      <BankSection />
      <AlertsSection />
      <PrivacySection />
      <PasswordSection />
      <SessionSection />
      <Section title="Privacy" description="What Ledgerly collects, who it’s shared with, and your choices.">
        <Link to="/privacy" className="text-sm font-semibold text-brand hover:underline">Read the Privacy Policy</Link>
      </Section>
      <DangerSection />
    </div>
  );
}
