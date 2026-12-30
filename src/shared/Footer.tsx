import { Link } from 'react-router-dom';
import { Logo } from './Logo';
import { SITE } from './site';

const LINKS = [
  { to: '/about', label: 'About' },
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/terms', label: 'Terms' },
  { to: '/about#contact', label: 'Contact' },
];

/** Site-wide footer: the wordmark, legal links and the copyright line. */
export function Footer({ className = '', width = 'max-w-5xl' }: { className?: string; width?: string }) {
  const year = new Date().getFullYear();
  return (
    <footer className={`border-t border-line ${className}`}>
      <div className={`mx-auto flex ${width} flex-col gap-6 px-4 py-10 sm:flex-row sm:items-start sm:justify-between sm:px-8`}>
        <div className="max-w-xs">
          <Logo />
          <p className="mt-2 text-sm text-muted">Know where your money goes, and what’s worth a second look.</p>
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {LINKS.map(({ to, label }) => (
              <li key={to}><Link to={to} className="text-muted hover:text-fg hover:underline">{label}</Link></li>
            ))}
          </ul>
        </nav>
      </div>
      <div className={`mx-auto ${width} px-4 pb-10 text-xs text-muted sm:px-8`}>
        © {year} {SITE.ownerName ?? 'Ledgerly'}. All rights reserved.
      </div>
    </footer>
  );
}
