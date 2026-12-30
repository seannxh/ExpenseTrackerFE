import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Logo } from '@/shared/Logo';
import { FallingWords } from '@/shared/FallingWords';
import { CoinJarArt } from '@/shared/Illustrations';
import { usePageTitle } from '@/app/pageTitle';

const LINES = [
  ['Rent', '1,450.00'], ['Corner Market', '64.18'], ['Night train tickets', '212.00'], ['Water and power', '96.40'], ['Noodle bar', '23.75'], ['Phone plan', '35.00'],
];

/** Split-screen shell for sign-in pages: the form, and a sample statement. */
export default function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  usePageTitle(useLocation().pathname);
  return (
    <div className="grid min-h-full lg:grid-cols-2">
      <main className="flex flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" aria-label="Ledgerly home"><Logo /></Link>
          <Link to="/" className="inline-flex h-11 items-center gap-1.5 rounded-md px-3 text-[15px] font-semibold text-muted hover:bg-surface-2 hover:text-fg"><ArrowLeft className="h-4 w-4" aria-hidden /> Back to home</Link>
        </div>
        <div className="m-auto w-full max-w-[400px] py-12">
          <h1 className="text-3xl font-extrabold tracking-tight"><FallingWords text={title} /></h1>
          <p className="mt-2 text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-8 text-muted">{footer}</p>
        </div>
        <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
          <span>© {new Date().getFullYear()} Ledgerly</span>
          <Link to="/privacy" className="hover:text-fg hover:underline">Privacy Policy</Link>
          <Link to="/terms" className="hover:text-fg hover:underline">Terms</Link>
          <Link to="/about" className="hover:text-fg hover:underline">About</Link>
        </nav>
      </main>
      <aside className="hero hidden flex-col justify-center px-16 lg:flex">
        <CoinJarArt className="mb-8 h-36 w-auto self-start" />
        <p className="max-w-md text-4xl font-extrabold leading-tight tracking-tight"><FallingWords text="Know where your money goes, and what’s worth a second look." startMs={150} /></p>
        <ul className="mt-12 max-w-md text-lg" aria-label="Sample statement">
          {LINES.map(([t, a]) => <li key={t} className="flex justify-between border-b border-line px-2 py-3 tabular-nums"><span>{t}</span><span>{a}</span></li>)}
        </ul>
      </aside>
    </div>
  );
}
