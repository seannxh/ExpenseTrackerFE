import { useEffect, type ReactNode } from 'react';
import { isSignedIn } from '@/features/auth/session';
import { Link, useLocation } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { Logo } from '@/shared/Logo';
import { Footer } from '@/shared/Footer';
import { useTheme } from '@/app/theme';
import { usePageTitle } from '@/app/pageTitle';

/** Shell for pages anyone can open, signed in or not: Privacy, Terms, About and Not found. */
export default function PublicLayout({ children }: { children: ReactNode }) {
  const { theme, toggle } = useTheme();
  const { pathname, hash } = useLocation();
  usePageTitle(pathname);
  useEffect(() => {
    const target = hash ? document.getElementById(hash.slice(1)) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  const signedIn = isSignedIn();

  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-4 px-4 sm:px-8">
          <Link to="/" aria-label="Ledgerly home"><Logo /></Link>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg cursor-pointer">
              {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </button>
            <Link to={signedIn ? '/dashboard' : '/login'} className="text-sm font-semibold text-brand hover:underline">
              {signedIn ? 'Back to Ledgerly' : 'Sign in'}
            </Link>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-8">{children}</main>
      <Footer />
    </div>
  );
}

/** Heading block shared by the public pages. */
export function PageHeading({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <div className="mb-10">
      <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
    </div>
  );
}

/** Shown on legal pages while any owner detail is still blank. */
export function DraftNotice() {
  return (
    <div role="note" className="mb-8 rounded-lg border border-brand/40 bg-brand-soft px-4 py-3 text-sm text-fg">
      Draft: the highlighted blanks still need real details, and this page should be reviewed before launch.
    </div>
  );
}
