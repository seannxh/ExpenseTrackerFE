import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { AtSign } from 'lucide-react';
import { Button, Card, Input } from '@/shared/ui';
import { getApiMessage } from '@/shared/errors';
import { changeUsername, checkUsername, getMyProfile, type MyProfile } from './socialService';
import { friendlyDate, normalizeUsername, usernameProblem } from './usernames';

/** Settings card: shows @username and lets the person change it, with a live "already taken" check. */
export default function UsernameSection() {
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [draft, setDraft] = useState('');
  const [problem, setProblem] = useState('');
  const [free, setFree] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getMyProfile().then((p) => { setProfile(p); setDraft(p.username); }).catch(() => setProblem('Couldn’t load your username.'));
  }, []);

  const wanted = normalizeUsername(draft);
  const changed = !!profile && wanted !== profile.username;
  const locked = !!profile?.canChangeUsernameAt;

  // Ask the server once typing pauses, so "already taken" shows before they press Save.
  useEffect(() => {
    setFree(false);
    if (!changed) { setProblem(''); return; }
    const local = usernameProblem(wanted);
    if (local) { setProblem(local); return; }
    setProblem('');
    const c = new AbortController();
    const t = window.setTimeout(() => {
      checkUsername(wanted, c.signal)
        .then((r) => { setProblem(r.available ? '' : r.message ?? 'That username isn’t available.'); setFree(r.available); })
        .catch(() => { /* the save will tell them */ });
    }, 350);
    return () => { window.clearTimeout(t); c.abort(); };
  }, [wanted, changed]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const p = await changeUsername(wanted);
      setProfile(p);
      setDraft(p.username);
      toast.success(`You’re now @${p.username}`);
    } catch (err) {
      setProblem(getApiMessage(err, 'Couldn’t change your username.'));
    } finally {
      setSaving(false);
    }
  };

  const days = profile?.usernameChangeDays ?? 30;
  const hint = locked
    ? `You can change it again on ${friendlyDate(profile!.canChangeUsernameAt!)}.`
    : free ? 'That one’s free.' : `Letters, numbers and underscores. You can change it once every ${days} days.`;

  return (
    <Card className="p-6">
      <h2 className="text-base font-semibold">Username</h2>
      <p className="mb-5 mt-0.5 text-sm text-muted">
        Other people see your @username, never your name or email.
        {profile && <> <Link to={`/u/${profile.username}`} className="font-semibold text-brand hover:underline">{profile.followers} {profile.followers === 1 ? 'follower' : 'followers'} · {profile.following} following</Link></>}
      </p>
      <form onSubmit={onSubmit} className="flex flex-col gap-4 sm:flex-row sm:items-start sm:[&>button]:mt-[26px]">
      <div className="flex-1">
        <Input label="Username" value={draft} maxLength={21} autoCapitalize="none" autoCorrect="off" spellCheck={false}
          left={<AtSign className="h-4 w-4" aria-hidden />} disabled={!profile || locked}
          onChange={(e) => setDraft(e.target.value.replace(/^@/, ''))} error={problem || undefined} hint={hint} />
      </div>
      <Button type="submit" loading={saving} disabled={!changed || !!problem || locked}>Save username</Button>
      </form>
    </Card>
  );
}
