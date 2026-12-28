import { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Camera, Loader2, LogOut, Moon, Plus, Sun } from 'lucide-react';
import { Logo } from '@/shared/Logo';
import { PageLoader } from '@/shared/PageLoader';
import { Footer } from '@/shared/Footer';
import { Button } from '@/shared/ui';
import Assistant from '@/features/assistant/Assistant';
import { ExpensesProvider, useExpenses } from '@/features/expenses/expenses-context';
import { useTheme } from './theme';
import { usePageTitle } from './pageTitle';
import { ProfileProvider } from '@/features/settings/profile';
import { logoutRemote, signout } from '@/features/auth/authService';
import { cn } from '@/shared/utils';
import { Badge, UnreadProvider, useUnread } from '@/features/social/useUnread';

const NAV = [
  { to: '/dashboard', label: 'Overview' },
  { to: '/transactions', label: 'Transactions' },
  { to: '/deals', label: 'Deals' },
  { to: '/friends', label: 'Friends' },
  { to: '/messages', label: 'Messages' },
  { to: '/price-watch', label: 'Price watch' },
  { to: '/settings', label: 'Settings' },
] as const;

function Frame() {
  const [assistantOpen, setAssistantOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const { openAdd, scan, scanning } = useExpenses();
  const navigate = useNavigate();
  const unread = useUnread();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  usePageTitle(pathname);

  const handleSignOut = async () => {
    await logoutRemote(); // revoke the refresh token server-side (never blocks signing out)
    signout();
    navigate('/login', { replace: true });
  };
  const icon = 'grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg cursor-pointer';

  return (
    <div className="min-h-full xl:pr-[400px]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-bg focus:p-3">Skip to content</a>
      <header className="sticky top-0 z-20 border-b border-line bg-bg">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-8 px-4 sm:h-18 sm:flex-nowrap sm:px-8">
          <div className="flex h-14 items-center"><Logo /></div>
          <nav aria-label="Main" className="order-last flex w-full gap-6 overflow-x-auto sm:order-none sm:w-auto">
            {NAV.map(({ to, label }) => (
              <NavLink key={to} to={to} className={({ isActive }) => cn('flex h-11 shrink-0 items-center border-b-[3px] text-[15px] sm:h-18', isActive ? 'border-brand font-semibold text-brand' : 'border-transparent text-muted hover:text-fg')}>
                {label}
                {to === '/friends' && <Badge count={unread.friendRequests} label="friend requests" />}
                {to === '/messages' && <Badge count={unread.messages} label="unread messages" />}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center">
            <button onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} className={icon}>{theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}</button>
            <button onClick={handleSignOut} aria-label="Sign out" title="Sign out" className={icon}><LogOut className="h-[18px] w-[18px]" /></button>
            <label title="Scan a receipt" className={cn(icon, 'focus-within:outline-2 focus-within:outline-brand', scanning && 'pointer-events-none')}>
              {scanning ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Camera className="h-5 w-5" aria-hidden />}
              <span className="sr-only">{scanning ? 'Reading your receipt' : 'Scan a receipt'}</span>
              <input type="file" accept="image/*" disabled={scanning} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) { navigate('/dashboard'); scan(f); } }} />
            </label>
            <Button onClick={openAdd} className="ml-2 whitespace-nowrap"><Plus className="h-4 w-4" aria-hidden /> <span>Add<span className="hidden sm:inline"> expense</span></span></Button>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-5xl px-4 pb-16 pt-10 sm:px-8"><Suspense fallback={<PageLoader />}><Outlet /></Suspense></main>
      <Footer className="pb-20 xl:pb-0" />
      <Assistant open={assistantOpen} onOpen={() => setAssistantOpen(true)} onClose={() => setAssistantOpen(false)} />
    </div>
  );
}

export default function AppShell() {
  return (
    <ProfileProvider>
      <ExpensesProvider>
        <UnreadProvider>
          <Frame />
        </UnreadProvider>
      </ExpensesProvider>
    </ProfileProvider>
  );
}
