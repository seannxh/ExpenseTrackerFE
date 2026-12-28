import type { ReactNode } from 'react';
import { Logo } from '@/shared/Logo';

const LINES = [
  ['Rent', '1,450.00'], ['Corner Market', '64.18'], ['Night train tickets', '212.00', 'mark'], ['Water and power', '96.40'], ['Noodle bar', '23.75'], ['Phone plan', '35.00'],
];

/** Split-screen shell for sign-in pages: the form, and a sample statement with one line marked. */
export default function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="grid min-h-full lg:grid-cols-2">
      <main className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="m-auto w-full max-w-[400px] py-12">
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-2 text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-8 text-muted">{footer}</p>
        </div>
      </main>
      <aside className="hero hidden flex-col justify-center px-16 lg:flex">
        <p className="max-w-md text-4xl font-extrabold leading-tight tracking-tight">Know where your money goes, and what’s worth a second look.</p>
        <ul className="mt-12 max-w-md text-lg" aria-label="Sample statement">
          {LINES.map(([t, a, m]) => <li key={t} className={`flex justify-between border-b border-line px-2 py-3 tabular-nums ${m ? 'row-mark font-semibold text-[#14201f]' : ''}`}><span>{t}</span><span>{a}</span></li>)}
        </ul>
      </aside>
    </div>
  );
}
