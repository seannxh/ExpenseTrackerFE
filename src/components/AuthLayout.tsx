import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import { Logo } from './Logo';
import { formatMoney } from '../lib/utils';

const points = [
  { icon: BarChart3, title: 'See where it goes', text: 'Category breakdowns and trends, updated as you spend.' },
  { icon: Sparkles, title: 'Ask the assistant', text: 'Get answers about your spending in plain English.' },
  { icon: ShieldCheck, title: 'Private by default', text: 'Your data is tied to your account and encrypted in transit.' },
];

/** Split-screen shell used by login / signup. */
export default function AuthLayout({ title, subtitle, children, footer }: {
  title: string; subtitle: string; children: ReactNode; footer: ReactNode;
}) {
  return (
    <div className="grid min-h-full lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-[#0f1020] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-indigo-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-16 h-96 w-96 rounded-full bg-violet-500/25 blur-3xl" />

        <Logo light />

        <div className="relative max-w-md">
          <h2 className="text-4xl font-semibold leading-tight tracking-tight">
            Know your money.<br />Keep more of it.
          </h2>
          <p className="mt-4 text-base text-white/70">
            A calm, clear home for your everyday spending — built to make budgeting feel effortless.
          </p>

          <ul className="mt-10 space-y-5">
            {points.map(({ icon: Icon, title: t, text }) => (
              <li key={t} className="flex gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white/10 ring-1 ring-white/15">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-medium">{t}</p>
                  <p className="text-sm text-white/60">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Decorative product preview */}
        <div className="relative rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10 backdrop-blur">
          <div className="flex items-center justify-between text-sm text-white/60">
            <span>Spent this month</span>
            <span className="inline-flex items-center gap-1 text-emerald-300"><TrendingUp className="h-4 w-4" /> 8.2% under budget</span>
          </div>
          <p className="mt-1 text-3xl font-semibold tracking-tight">{formatMoney(2184.5)}</p>
          <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-white/10">
            <span className="w-[38%] bg-indigo-400" /><span className="w-[24%] bg-orange-400" />
            <span className="w-[16%] bg-sky-400" /><span className="w-[10%] bg-pink-400" />
          </div>
        </div>
      </aside>

      {/* Form panel */}
      <main className="flex items-center justify-center px-6 py-12">
        <div className="anim-pop w-full max-w-[400px]">
          <Link to="/" className="mb-10 inline-block lg:hidden"><Logo /></Link>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-sm text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-8 text-center text-sm text-muted">{footer}</p>
        </div>
      </main>
    </div>
  );
}
