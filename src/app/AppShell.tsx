import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Camera, Loader2, LogOut, Menu, Moon, Plus, Sun, X } from 'lucide-react';
import { Logo } from '@/shared/Logo';
import { PageLoader } from '@/shared/PageLoader';
import { Footer } from '@/shared/Footer';
import { Button } from '@/shared/ui';
import Assistant from '@/features/assistant/Assistant';
import { ExpensesProvider, useExpenses } from '@/features/expenses/expenses-context';
import { AccountTheme } from './AccountTheme';
import { preloadPages } from './preload';
import { useTheme } from './theme';
import { usePageTitle } from './pageTitle';
import { ProfileProvider } from '@/features/settings/profile';
import { useSignOut } from '@/features/auth/useSignOut';
import { refreshBalances } from '@/features/bank/balances';
import { arrived } from '@/shared/waiting';
import { useDismiss } from '@/shared/useDismiss';
import { cn } from '@/shared/utils';
import { DemoBar } from '@/demo/DemoBar';
import { isDemoTab } from '@/demo/flag';
import { Badge, UnreadProvider, useUnread } from '@/features/social/useUnread';

// Side by side from lg up; on small screens they're in the menu button.
const NAV = [
  { to: '/dashboard', label: 'Overview' },
  { to: '/profile', label: 'Profile' },
  { to: '/transactions', label: 'Transactions' },
  { to: '/deals', label: 'Deals' },
  { to: '/friends', label: 'Friends' },
  { to: '/messages', label: 'Messages' },
  { to: '/settings', label: 'Settings' },
] as const;
// With the assistant beside the page, a 1280 px screen has no room for these two. Settings has both, at every size.
const barIcon = 'max-sm:hidden xl:max-[1400px]:hidden';
const icon = 'grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg cursor-pointer';

function NavBadge({ to }: { to: string }) {
  const unread = useUnread();
  if (to === '/friends') return <Badge count={unread.friendRequests} label="friend requests" />;
  if (to === '/messages') return <Badge count={unread.messages} label="unread messages" />;
  return null;
}

/**
 * Every page in a small two-column card under the menu button. It floats over the page instead of pushing it down, and
 * keeps its own state, so opening it doesn't lay out or redraw anything else.
 */
function PhoneMenu({ theme, onTheme, onSignOut }: { theme: 'light' | 'dark'; onTheme: () => void; onSignOut: () => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useDismiss(open, (byEscape) => { setOpen(false); if (byEscape) button.current?.focus(); }, box);
  const row = 'flex h-11 items-center gap-2 rounded-md px-3 text-base cursor-pointer';
  return (
    <div ref={box} className="lg:hidden">
      <button ref={button} type="button" onClick={() => setOpen((o) => !o)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-nav" className={cn(icon, 'ml-1')}>
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>
      {open && (
        <nav id="mobile-nav" aria-label="Main" className="anim-pop absolute right-3 top-full mt-2 grid w-[min(20rem,calc(100vw-1.5rem))] origin-top-right grid-cols-2 gap-1 rounded-xl border border-line bg-bg p-2 shadow-xl shadow-black/20 sm:right-8">
          {NAV.map(({ to, label }) => (
            <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => cn(row, isActive ? 'bg-brand-soft text-brand' : 'text-fg hover:bg-surface-2')}>
              <span>{label}</span><NavBadge to={to} />
            </NavLink>
          ))}
          {/* On phones the bar only has room for scan, add and this menu, so these two move here. */}
          <hr className="col-span-2 mx-1 border-line sm:hidden" />
          <button type="button" onClick={onTheme} className={cn(row, 'whitespace-nowrap hover:bg-surface-2 sm:hidden')}>
            {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" aria-hidden /> : <Moon className="h-[18px] w-[18px]" aria-hidden />} {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
          <button type="button" onClick={() => { setOpen(false); onSignOut(); }} className={cn(row, 'whitespace-nowrap hover:bg-surface-2 sm:hidden')}>
            <LogOut className="h-[18px] w-[18px]" aria-hidden /> Sign out
          </button>
        </nav>
      )}
    </div>
  );
}

/** Sits beside the page inside Suspense, so it only runs once the page's code is here. Its numbers decide the rest. */
function Arrived() {
  const { loading } = useExpenses();
  useEffect(() => { if (!loading) arrived(); }, [loading]);
  return null;
}

function Frame() {
  const [assistantOpen, setAssistantOpen] = useState(false);
  const openAssistant = useCallback(() => setAssistantOpen(true), []);
  const closeAssistant = useCallback(() => setAssistantOpen(false), []);
  const { theme, toggle } = useTheme();
  const { openAdd, scan, scanning } = useExpenses();
  const navigate = useNavigate();
  const handleSignOut = useSignOut();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  usePageTitle(pathname);
  useEffect(preloadPages, []);
  useEffect(() => { refreshBalances().catch(() => { /* the last ones stay */ }); }, []);

  return (
    <div className="flex min-h-full flex-col overflow-x-clip xl:pr-[400px]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-bg focus:p-3">Skip to content</a>
      {isDemoTab && <DemoBar onLeave={handleSignOut} />}
      <header className="sign-nav sticky top-0 z-20 border-b border-line bg-bg">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-x-6 px-4 sm:h-18 sm:px-8 xl:max-2xl:gap-x-4">
          <Logo />
          <nav aria-label="Main" className="hidden items-center gap-3 lg:flex 2xl:gap-4 min-[1700px]:gap-7">
            {NAV.map(({ to, label }) => (
              <NavLink key={to} to={to} className={({ isActive }) => cn('flex h-18 shrink-0 items-center whitespace-nowrap border-b-[3px] text-[15px] 2xl:text-base', isActive ? 'border-brand text-brand' : 'border-transparent text-fg hover:text-brand')}>
                <span className="sign-word">{label}</span><NavBadge to={to} />
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <button onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} className={cn(icon, barIcon)}>{theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}</button>
            <button onClick={handleSignOut} aria-label="Sign out" title="Sign out" className={cn(icon, barIcon)}><LogOut className="h-[18px] w-[18px]" /></button>
            <label title="Scan a receipt" className={cn(icon, 'focus-within:outline-2 focus-within:outline-brand', scanning && 'pointer-events-none')}>
              {scanning ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Camera className="h-5 w-5" aria-hidden />}
              <span className="sr-only">{scanning ? 'Reading your receipt' : 'Scan a receipt'}</span>
              <input type="file" accept="image/*" disabled={scanning} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) { navigate('/dashboard'); scan(f); } }} />
            </label>
            <Button onClick={openAdd} className="ml-2 whitespace-nowrap text-base!"><Plus className="h-4 w-4" aria-hidden /> <span>Add<span className="hidden sm:inline lg:max-2xl:hidden"> expense</span></span></Button>
            <PhoneMenu theme={theme} onTheme={toggle} onSignOut={handleSignOut} />
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-6 sm:px-8 sm:pt-10"><Suspense fallback={<PageLoader />}><Outlet /><Arrived /></Suspense></main>
      <Footer className="pb-20 xl:pb-0" />
      <Assistant open={assistantOpen} onOpen={openAssistant} onClose={closeAssistant} />
    </div>
  );
}

export default function AppShell() {
  return (
    <ProfileProvider>
      <AccountTheme />
      <ExpensesProvider>
        <UnreadProvider>
          <Frame />
        </UnreadProvider>
      </ExpensesProvider>
    </ProfileProvider>
  );
}
