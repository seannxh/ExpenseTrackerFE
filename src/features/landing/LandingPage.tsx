import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import { usePageTitle } from '@/app/pageTitle';
import { useTheme } from '@/app/theme';
import { FallingWords } from '@/shared/FallingWords';
import { Footer } from '@/shared/Footer';
import { CoinJarArt } from '@/shared/Illustrations';
import { Logo } from '@/shared/Logo';
import { cn } from '@/shared/utils';
import AppShowcase from './AppShowcase';
import AssistantDemo from './AssistantDemo';
import BudgetDemo from './BudgetDemo';
import GoalDemo from './GoalDemo';
import NetWorthDemo from './NetWorthDemo';
import PriceDropDemo from './PriceDropDemo';
import ReceiptDemo from './ReceiptDemo';
import RenewalsDemo from './RenewalsDemo';
import { Reveal } from './Reveal';
import ShareDemo from './ShareDemo';
import WaysInDemo from './WaysInDemo';
import { reducedMotion } from './useSeen';
import deskNarrow from './images/desk-900.webp';
import deskWide from './images/desk-1900.webp';

const WRAP = 'mx-auto w-full max-w-[1240px] px-4 sm:px-8';
const BIG = 'inline-flex h-13 items-center justify-center gap-2 rounded-md px-6 text-base font-semibold transition-[background-color,transform] duration-150 active:scale-[0.97] cursor-pointer';
const SECTION_TITLE = 'max-w-3xl text-4xl font-extrabold leading-[1.08] tracking-[-0.03em] sm:text-6xl';
/** On walnut, the light and dark modes share the same cream button. */
const ON_WOOD = 'bg-[#f9f1dc] text-[#2b1d13] hover:bg-white focus-visible:outline-white';

const REST = [
  ['Statement import', 'Bring in a CSV file from your bank or card. It’s read on your own device, and you choose which rows to keep.'],
  ['Refunds and paychecks', 'A refund comes off the category you bought it in. A paycheck never counts as spending.'],
  ['Month against month', 'See today next to the same day last month, which kinds of spending moved, and how the last six months went.'],
  ['Loans worked out', 'Enter what’s on the loan papers. Ledgerly works out the payment, the balance today and how long is left.'],
  ['Crypto at today’s price', 'Add a coin by amount, or by its public wallet address, and it counts toward your net worth.'],
  ['A private profile', 'Only people you follow each other with can open it, and you choose what it shows.'],
];

const YOURS = [
  ['No ads, no trackers', 'Your data isn’t sold, and it isn’t used to train AI models.'],
  ['You press save', 'The assistant can draft an expense. It only goes in your books when you save it.'],
  ['Take it with you', 'Export your transactions as a CSV file whenever you like.'],
  ['Leave when you want', 'Delete your account in Settings, and your entries go with it.'],
];

/** One feature: what it does beside the thing itself. `flip` puts the demo first on wide screens. */
function Feature({ title, flip, demo, children }: { title: string; flip?: boolean; demo: ReactNode; children: ReactNode }) {
  return (
    <Reveal className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
      <div className={cn('lg:col-span-5', flip && 'lg:order-2')}>
        <h3 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{title}</h3>
        <div className="mt-4 max-w-md space-y-3 text-lg leading-relaxed text-muted">{children}</div>
      </div>
      <div className="lg:col-span-7">{demo}</div>
    </Reveal>
  );
}

/** A shorter feature for a pair side by side: words on top, the demo under them. */
function HalfFeature({ title, demo, children }: { title: string; demo: ReactNode; children: ReactNode }) {
  return (
    <Reveal className="flex flex-col">
      <h3 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{title}</h3>
      <p className="mb-6 mt-3 max-w-md text-lg leading-relaxed text-muted">{children}</p>
      <div className="flex-1 *:h-full">{demo}</div>
    </Reveal>
  );
}

/** The front page for people who aren't signed in. It makes no requests to the backend, so it works while that sleeps. */
export default function LandingPage() {
  usePageTitle('/');
  const { theme, toggle } = useTheme();
  const [live, setLive] = useState(false);

  const startDemo = () => {
    setLive(true);
    document.getElementById('demo')?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
  };

  return (
    <div className="flex min-h-full flex-col overflow-x-clip">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-bg focus:p-3">Skip to content</a>
      <header className="sign-nav sticky top-0 z-20 border-b border-line bg-bg">
        <div className={cn(WRAP, 'flex h-16 items-center gap-6 sm:h-18')}>
          <Link to="/" aria-label="Ledgerly home"><Logo /></Link>
          <nav aria-label="On this page" className="ml-6 hidden items-center gap-8 text-lg md:flex">
            <a href="#demo" className="hover:text-brand"><span className="sign-word">Demo</span></a>
            <a href="#about" className="hover:text-brand"><span className="sign-word">What it is</span></a>
            <a href="#features" className="hover:text-brand"><span className="sign-word">Features</span></a>
            <a href="#your-data" className="hover:text-brand"><span className="sign-word">Your data</span></a>
          </nav>
          <div className="ml-auto flex items-center gap-1 sm:gap-3">
            <button type="button" onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} className="hidden h-11 w-11 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg cursor-pointer sm:grid">
              {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </button>
            <Link to="/login" className="inline-flex h-11 items-center rounded-md px-3 text-lg hover:bg-surface-2"><span className="sign-word">Sign in</span></Link>
            <Link to="/signup" className="inline-flex h-11 items-center rounded-md bg-brand px-4 text-lg text-brand-fg hover:bg-brand-hover"><span className="sign-word">Sign up</span></Link>
          </div>
        </div>
      </header>

      <main id="main" className="flex-1">
        <section className="relative isolate overflow-hidden bg-[#1d110a] text-white">
          <picture>
            <source media="(max-width: 767px)" srcSet={deskNarrow} />
            <img src={deskWide} alt="" fetchPriority="high" className="anim-settle absolute inset-y-0 right-0 -z-10 h-full w-full object-cover object-top md:w-4/5 md:object-left-top" />
          </picture>
          <div aria-hidden className="absolute inset-0 -z-10 bg-[#1d110a]/80 md:bg-transparent md:bg-linear-to-r md:from-[#1d110a] md:from-20% md:via-[#1d110a]/60 md:via-50% md:to-transparent" />
          <div className={cn(WRAP, 'pb-56 pt-16 sm:pt-24 md:pb-80 lg:pt-28')}>
            <h1 className="max-w-3xl text-[clamp(2.75rem,7vw,5.25rem)] font-extrabold leading-[1.02] tracking-[-0.035em]"><FallingWords text="Know what’s still yours to spend" /></h1>
            <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-[#ecd3bd] sm:text-xl">
              Ledgerly sets your spending against your take-home pay as the month goes. When something’s worth a second look, it shows you the purchases behind it.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/signup" className={cn(BIG, ON_WOOD)}>Create an account <ArrowRight className="h-5 w-5" aria-hidden /></Link>
              <button type="button" onClick={startDemo} className={cn(BIG, 'border border-white/45 hover:bg-white/10 focus-visible:outline-white')}>Try the live demo</button>
            </div>
          </div>
        </section>

        <section id="demo" aria-label="Live demo" className={cn(WRAP, 'relative -mt-40 scroll-mt-24 md:-mt-56')}>
          <AppShowcase live={live} onStart={startDemo} />
          <p className="mx-auto mt-6 max-w-2xl text-pretty text-center text-muted">This is the real app, running on a made-up person’s money. No account needed, and nothing you change is kept.</p>
        </section>

        <section id="about" aria-labelledby="about-title" className={cn(WRAP, 'scroll-mt-20 pt-24 sm:pt-32')}>
          <Reveal className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <h2 id="about-title" className={SECTION_TITLE}>A spending tracker that starts with your pay</h2>
              <div className="mt-6 max-w-lg space-y-4 text-lg leading-relaxed text-muted">
                <p>Ledgerly is a web app for looking after your own money. Tell it what you take home in a month, add what you spend, and it keeps one figure up front: what’s still yours to spend.</p>
                <p>It’s for people who want to know where the month stands without running a spreadsheet. Add a purchase whichever way is easiest, and look back whenever you wonder where the money went.</p>
                <p>It works in the browser on your phone or computer, so there’s nothing to install.</p>
              </div>
            </div>
            <div className="lg:col-span-6"><WaysInDemo /></div>
          </Reveal>
        </section>

        <section id="features" aria-labelledby="features-title" className={cn(WRAP, 'scroll-mt-20 py-24 sm:py-32')}>
          <h2 id="features-title" className={SECTION_TITLE}>Less bookkeeping, more knowing</h2>
          <div className="mt-16 space-y-24 sm:mt-20 sm:space-y-32">
            <Feature title="Ask, and see the proof" demo={<AssistantDemo />}>
              <p>Ask about your spending in plain words. The answer comes with the exact expenses it was added up from, so you can check it.</p>
              <p>Tell it what you spent and it drafts the entry for you. It also speaks up by itself when a purchase is bigger than usual, or a category is climbing.</p>
            </Feature>
            <Feature title="A warning while it still helps" flip demo={<BudgetDemo />}>
              <p>Set a monthly limit for a category. Ledgerly speaks up at 80%, and again if you go over.</p>
              <p>Move the slider to see what it would say.</p>
            </Feature>
            <Feature title="The receipt does the typing" demo={<ReceiptDemo />}>
              <p>Take a photo. Ledgerly reads the store, the amount and the date, and picks a category.</p>
              <p>A clear receipt saves itself, with Undo close by. If the date is hard to read, you get the form filled in to check.</p>
            </Feature>
          </div>
        </section>

        <section aria-labelledby="longer-title" className="border-y border-line bg-surface-2">
          <div className={cn(WRAP, 'py-24 sm:py-32')}>
            <h2 id="longer-title" className={SECTION_TITLE}>Then look past this month</h2>
            <div className="mt-16 space-y-24 sm:mt-20 sm:space-y-32">
              <Feature title="Everything you own, minus what you owe" flip demo={<NetWorthDemo />}>
                <p>Put your savings, retirement, car, home and crypto on one side, and your loans and cards on the other. Ledgerly keeps the total, and a chart of how it moves.</p>
                <p>A home can fill in its own estimate from the address. A car or a house can carry its loan with it, so you see the part that’s really yours.</p>
              </Feature>
              <div className="grid gap-x-12 gap-y-20 md:grid-cols-2">
                <HalfFeature title="A date for the thing you’re saving for" demo={<GoalDemo />}>Name a goal and what it costs. Ledgerly looks at what you put aside each month and tells you when you’ll get there. Only you can see it.</HalfFeature>
                <HalfFeature title="Know what renews before it does" demo={<RenewalsDemo />}>When the same charge comes back a month later, Ledgerly notices and lists what’s due in the next month, so you can cancel what you don’t use.</HalfFeature>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="less-title" className={cn(WRAP, 'py-24 sm:py-32')}>
          <h2 id="less-title" className={SECTION_TITLE}>Pay less for the same things</h2>
          <div className="mt-16 space-y-24 sm:mt-20 sm:space-y-32">
            <Feature title="Get the difference back" demo={<PriceDropDemo />}>
              <p>Some stores refund the difference when a price drops soon after you buy. Watch a purchase, and if you see it cheaper, type in the new price.</p>
              <p>Ledgerly tells you what to ask for and the last day to ask. It starts from the usual rules at Target, Best Buy, Amazon and Walmart, and you can set the date from your own receipt.</p>
            </Feature>
            <Feature title="Pass a good price along" flip demo={<ShareDemo />}>
              <p>The deals board is where people who use Ledgerly post prices worth knowing. Vote, reply, or save one for later.</p>
              <p>Add friends by their @username to message them and send a deal straight into the chat. People see your username, never your name or email.</p>
            </Feature>
          </div>
        </section>

        <section aria-labelledby="rest" className="border-y border-line bg-surface-2">
          <div className={cn(WRAP, 'grid gap-10 py-20 sm:py-28 lg:grid-cols-12 lg:gap-12')}>
            <h2 id="rest" className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:col-span-4">Also in the ledger</h2>
            <dl className="border-t-2 border-brand lg:col-span-8">
              {REST.map(([name, text]) => (
                <div key={name} className="grid gap-1 border-b border-line py-5 sm:grid-cols-[13rem_1fr] sm:gap-6">
                  <dt className="text-lg font-bold">{name}</dt>
                  <dd className="text-pretty leading-relaxed text-muted">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="your-data" aria-labelledby="your-data-title" className={cn(WRAP, 'scroll-mt-20 py-24 sm:py-32')}>
          <Reveal>
            <h2 id="your-data-title" className="max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-[-0.03em] sm:text-5xl">Your books stay yours</h2>
            <ul className="mt-12 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
              {YOURS.map(([title, text]) => (
                <li key={title} className="border-t-2 border-brand pt-5"><h3 className="text-lg font-bold">{title}</h3><p className="mt-1.5 leading-relaxed text-muted">{text}</p></li>
              ))}
            </ul>
            <p className="mt-12 max-w-2xl leading-relaxed text-muted">
              Assistant questions and receipt photos are read by OpenAI. The <Link to="/privacy" className="font-semibold text-brand underline underline-offset-4">Privacy Policy</Link> lists what is sent, to whom, and how long it’s kept.
            </p>
          </Reveal>
        </section>

        <section className="hero">
          <div className={cn(WRAP, 'flex flex-col items-start gap-10 py-20 sm:py-24 md:flex-row md:items-center md:justify-between')}>
            <div>
              <h2 className="max-w-xl text-4xl font-extrabold leading-[1.08] tracking-[-0.03em] sm:text-5xl">Start with this month</h2>
              <p className="mt-4 max-w-md text-lg text-muted">Add your take-home pay and your first few expenses. Ledgerly does the sums from there.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/signup" className={cn(BIG, ON_WOOD)}>Create an account <ArrowRight className="h-5 w-5" aria-hidden /></Link>
                <Link to="/login" className={cn(BIG, 'border border-white/45 hover:bg-white/10 focus-visible:outline-white')}>Sign in</Link>
              </div>
            </div>
            <CoinJarArt className="h-40 w-auto sm:h-52" />
          </div>
        </section>
      </main>
      <Footer className="border-t-0" width="max-w-[1240px]" />
    </div>
  );
}
