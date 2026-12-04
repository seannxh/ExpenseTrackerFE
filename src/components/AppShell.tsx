import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Menu, Moon, Plus, Receipt, Settings, Sun, X } from 'lucide-react';
import { Logo } from './Logo';
import { Button } from './ui';
import ChatWidget from './ChatAiWidget';
import { ExpensesProvider, useExpenses } from '../lib/expenses-context';
import { useTheme } from '../lib/theme';
import { ProfileProvider, useProfile } from '../lib/profile';
import { logoutRemote, signout } from '../services/authService';
import { cn, initials } from '../lib/utils';

const NAV = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: Receipt },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const navigate = useNavigate();
  const { profile, name, email } = useProfile();

  const handleSignOut = async () => {
    await logoutRemote(); // revoke the refresh token server-side (never blocks signing out)
    signout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-6 pt-6"><Logo /></div>

      <nav className="flex-1 space-y-1 px-3" aria-label="Main">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to} to={to} onClick={onNavigate}
            className={({ isActive }) => cn(
              'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
              isActive ? 'bg-brand-soft text-brand' : 'text-muted hover:bg-surface-2 hover:text-fg',
            )}
          >
            <Icon className="h-[18px] w-[18px]" /> {label}
          </NavLink>
        ))}
      </nav>

      <div className="m-3 rounded-xl border border-line bg-surface-2/60 p-3">
        <div className="flex items-center gap-3">
          {profile?.avatarUrl ? (
            <img src={profile.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-9 w-9 shrink-0 rounded-full object-cover" />
          ) : (
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand text-sm font-semibold text-brand-fg">
              {initials(name)}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{name}</p>
            <p className="truncate text-xs text-muted">{email}</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" className="mt-3 w-full justify-start" onClick={handleSignOut}>
          <LogOut className="h-4 w-4" /> Sign out
        </Button>
      </div>
    </div>
  );
}

function Frame() {
  const [drawer, setDrawer] = useState(false);
  const { theme, toggle } = useTheme();
  const { openAdd } = useExpenses();

  return (
    <div className="min-h-full">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-surface lg:block">
        <Sidebar />
      </aside>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="anim-fade absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} />
          <aside className="anim-slide absolute left-0 top-0 h-full w-72 border-r border-line bg-surface" style={{ animationName: 'fade-in' }}>
            <button onClick={() => setDrawer(false)} aria-label="Close menu"
              className="absolute right-3 top-4 rounded-lg p-1.5 text-muted hover:bg-surface-2"><X className="h-5 w-5" /></button>
            <Sidebar onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-line bg-bg/80 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3 lg:hidden">
            <button onClick={() => setDrawer(true)} aria-label="Open menu"
              className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-fg"><Menu className="h-5 w-5" /></button>
            <Logo compact />
          </div>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-2">
            <button onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="rounded-lg p-2.5 text-muted transition-colors hover:bg-surface-2 hover:text-fg">
              {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </button>
            <Button onClick={openAdd}><Plus className="h-4 w-4" /> Add expense</Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8">
          <Outlet />
        </main>
      </div>

      <ChatWidget />
    </div>
  );
}

export default function AppShell() {
  return (
    <ProfileProvider>
      <ExpensesProvider>
        <Frame />
      </ExpensesProvider>
    </ProfileProvider>
  );
}
