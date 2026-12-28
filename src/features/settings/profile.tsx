import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getMe, updateUser, type Profile } from '@/features/auth/authService';
import { getSessionUser } from '@/features/auth/session';

type Ctx = {
  profile: Profile | null;
  /** Display name: real profile name when loaded, otherwise derived from the token. */
  name: string;
  email: string;
  loading: boolean;
  /** Merge changes into the cached profile (after a successful update elsewhere). */
  patch: (changes: Partial<Profile>) => void;
  /** Persist the monthly take-home to the account. Rejects if the server refuses it. */
  saveTakeHome: (amount: number) => Promise<void>;
};

const ProfileContext = createContext<Ctx | null>(null);

export const useProfile = () => {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside <ProfileProvider>');
  return ctx;
};

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const c = new AbortController();
    getMe(c.signal)
      .then(setProfile)
      .catch((err) => {
        if (err?.name !== 'CanceledError' && err?.name !== 'AbortError') console.warn('[profile] could not load', err);
      })
      .finally(() => setLoading(false));
    return () => c.abort();
  }, []);

  const patch = useCallback((changes: Partial<Profile>) => setProfile((p) => (p ? { ...p, ...changes } : p)), []);

  const saveTakeHome = useCallback(async (amount: number) => {
    const value = Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) / 100 : 0;
    await updateUser({ monthlyTakeHome: value });
    setProfile((p) => (p ? { ...p, monthlyTakeHome: value } : p));
  }, []);

  const fallback = getSessionUser();
  const value = useMemo<Ctx>(() => ({
    profile,
    name: profile?.name || fallback?.name || 'there',
    email: profile?.email || fallback?.email || '',
    loading,
    patch,
    saveTakeHome,
  }), [profile, loading, patch, saveTakeHome, fallback?.name, fallback?.email]);

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}
