import { Suspense, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Camera, ChevronDown, Loader2, LogOut, Menu, Moon, Plus, Sun, X } from 'lucide-react';
import { Logo } from '@/shared/Logo';
import { PageLoader } from '@/shared/PageLoader';
import { Footer } from '@/shared/Footer';
import { Button } from '@/shared/ui';
import Assistant from '@/features/assistant/Assistant';
import { ExpensesProvider, useExpenses } from '@/features/expenses/expenses-context';
import { useTheme } from './theme';
import { usePageTitle } from './pageTitle';
import { ProfileProvider } from '@/features/settings/profile';
import { toast } from 'sonner';
import { logoutRemote, signout } from '@/features/auth/authService';
import { cn } from '@/shared/utils';
import { Badge, UnreadProvider, useUnread } from '@/features/social/useUnread';

// The first links sit in the bar; the rest go under "More" so the bar never
// needs to scroll. On small screens every link lives in the menu button.
const PRIMARY = [
  { to: '/dashboard', label: 'Overview' },
  { to: '/transactions', label: 'Transactions' },
  { to: '/deals', label: 'Deals' },
  { to: '/profile', label: 'Profile' },
  { to: '/friends', label: 'Friends' },
  { to: '/messages', label: 'Messages' },
] as const;
const MORE = [
  { to: '/net-worth', label: 'Net worth' },
  { to: '/price-watch', label: 'Price watch' },
  { to: '/settings', label: 'Settings' },
] as const;
const NAV = [...PRIMARY, ...MORE];

function Frame() {
  const [assistantOpen, setAssistantOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const { openAdd, scan, scanning } = useExpenses();
  const navigate = useNavigate();
  const unread = useUnread();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  useEffect(() => { window.scrollTo(0, 0); setMenuOpen(false); setMoreOpen(false); }, [pathname]);
  useEffect(() => {
    if (!moreOpen) return;
    const close = (e: MouseEvent) => { if (!moreRef.current?.contains(e.target as Node)) setMoreOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMoreOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [moreOpen]);
  const badge = (to: string) => (
    <>
      {to === '/friends' && <Badge count={unread.friendRequests} label="friend requests" />}
      {to === '/messages' && <Badge count={unread.messages} label="unread messages" />}
    </>
  );
  const moreActive = MORE.some(({ to }) => pathname.startsWith(to));
  usePageTitle(pathname);

  const handleSignOut = async () => {
    const confirmed = await logoutRemote();
    signout(); // this device forgets who signed in either way
    navigate('/', { replace: true });
    if (!confirmed) toast.warning('You’re signed out here, but we couldn’t reach the server to confirm it. On a shared computer, sign in and out once more.', { duration: 10000 });
  };
  const icon = 'grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg cursor-pointer';

  return (
    <div className="flex min-h-full flex-col overflow-x-clip xl:pr-[400px]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-bg focus:p-3">Skip to content</a>
      <header className="sign-nav sticky top-0 z-20 border-b border-line bg-bg">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-x-6 px-4 sm:h-18 sm:px-8 xl:max-2xl:gap-x-4">
          <Logo />
          <nav aria-label="Main" className="hidden items-center gap-6 lg:flex xl:max-2xl:gap-3 2xl:gap-5 min-[1700px]:gap-8">
            {PRIMARY.map(({ to, label }) => (
              <NavLink key={to} to={to} className={({ isActive }) => cn('flex h-18 shrink-0 items-center whitespace-nowrap border-b-[3px] text-[17px] xl:max-2xl:text-base', isActive ? 'border-brand text-brand' : 'border-transparent text-fg hover:text-brand')}>
                <span className="sign-word">{label}</span>{badge(to)}
              </NavLink>
            ))}
            <div ref={moreRef} className="relative">
              <button type="button" aria-haspopup="menu" aria-expanded={moreOpen} onClick={() => setMoreOpen((o) => !o)} className={cn('flex h-18 items-center gap-1 border-b-[3px] text-[17px] xl:max-2xl:text-base cursor-pointer', moreActive ? 'border-brand text-brand' : 'border-transparent text-fg hover:text-brand')}>
                <span className="sign-word">More</span> <ChevronDown className={cn('h-4 w-4 transition-transform', moreOpen && 'rotate-180')} aria-hidden />
              </button>
              {moreOpen && (
                <div role="menu" className="absolute left-0 top-full z-30 mt-1 min-w-44 rounded-md border border-line bg-bg py-1 shadow-lg">
                  {MORE.map(({ to, label }) => (
                    <NavLink key={to} to={to} role="menuitem" className={({ isActive }) => cn('block px-4 py-2.5 text-[17px] hover:bg-surface-2', isActive ? 'text-brand' : 'text-fg')}><span className="sign-word">{label}</span></NavLink>
                  ))}
                  {/* Below 2xl the bar has no room for these two, so they live here. */}
                  <div className="mt-1 border-t border-line pt-1 2xl:hidden">
                    <button type="button" role="menuitem" onClick={toggle} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-[17px] hover:bg-surface-2 cursor-pointer">
                      {theme === 'dark' ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />} {theme === 'dark' ? 'Light mode' : 'Dark mode'}
                    </button>
                    <button type="button" role="menuitem" onClick={handleSignOut} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-[17px] hover:bg-surface-2 cursor-pointer">
                      <LogOut className="h-4 w-4" aria-hidden /> Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <button onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} className={cn(icon, 'max-sm:hidden lg:max-2xl:hidden')}>{theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}</button>
            <button onClick={handleSignOut} aria-label="Sign out" title="Sign out" className={cn(icon, 'max-sm:hidden lg:max-2xl:hidden')}><LogOut className="h-[18px] w-[18px]" /></button>
            <label title="Scan a receipt" className={cn(icon, 'focus-within:outline-2 focus-within:outline-brand', scanning && 'pointer-events-none')}>
              {scanning ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Camera className="h-5 w-5" aria-hidden />}
              <span className="sr-only">{scanning ? 'Reading your receipt' : 'Scan a receipt'}</span>
              <input type="file" accept="image/*" disabled={scanning} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) { navigate('/dashboard'); scan(f); } }} />
            </label>
            <Button onClick={openAdd} className="ml-2 whitespace-nowrap text-[17px]!"><Plus className="h-4 w-4" aria-hidden /> <span>Add<span className="hidden sm:inline lg:max-2xl:hidden"> expense</span></span></Button>
            <button type="button" onClick={() => setMenuOpen((o) => !o)} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="mobile-nav" className={cn(icon, 'ml-1 lg:hidden')}>
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav id="mobile-nav" aria-label="Main" className="border-t border-line px-4 py-2 sm:px-8 lg:hidden">
            {NAV.map(({ to, label }) => (
              <NavLink key={to} to={to} className={({ isActive }) => cn('flex items-center rounded-md px-3 py-3 text-[17px] hover:bg-surface-2', isActive ? 'text-brand' : 'text-fg')}>
                <span className="sign-word">{label}</span>{badge(to)}
              </NavLink>
            ))}
            {/* On phones the bar only has room for scan, add and this menu, so these two move here. */}
            <div className="mt-1 flex gap-2 border-t border-line pt-2 sm:hidden">
              <button type="button" onClick={toggle} className="flex flex-1 items-center gap-2 rounded-md px-3 py-3 text-[17px] hover:bg-surface-2 cursor-pointer">
                {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" aria-hidden /> : <Moon className="h-[18px] w-[18px]" aria-hidden />} {theme === 'dark' ? 'Light mode' : 'Dark mode'}
              </button>
              <button type="button" onClick={handleSignOut} className="flex flex-1 items-center gap-2 rounded-md px-3 py-3 text-[17px] hover:bg-surface-2 cursor-pointer">
                <LogOut className="h-[18px] w-[18px]" aria-hidden /> Sign out
              </button>
            </div>
          </nav>
        )}
      </header>

      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-6 sm:px-8 sm:pt-10"><Suspense fallback={<PageLoader />}><Outlet /></Suspense></main>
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
