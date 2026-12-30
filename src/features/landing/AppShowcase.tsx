import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import { useTheme } from '@/app/theme';
import { LogoMark } from '@/shared/Logo';
import { Button } from '@/shared/ui';
import { cn } from '@/shared/utils';

const SCREENS = [
  { id: 'overview', label: 'Overview', path: '/dashboard', about: 'what’s left this month, how it compares with the last one, and what stands out' },
  { id: 'transactions', label: 'Transactions', path: '/transactions', about: 'every entry, with search, filters and a CSV export' },
  { id: 'profile', label: 'Profile', path: '/profile', about: 'your net worth, how it has moved, your goals, and what you own and owe' },
];

/** Pictures of the demo, named screen-shape-theme. */
const PICTURES = import.meta.glob<string>('./images/app/*.webp', { eager: true, query: '?url', import: 'default' });
const picture = (screen: string, shape: 'wide' | 'phone', theme: string) => PICTURES[`./images/app/${screen}-${shape}-${theme}.webp`];

const demoUrl = (path: string) => `/demo/index.html#${path}`;

/** The app itself on sample data: a picture first, and the working demo once someone asks for it. */
export default function AppShowcase({ live, onStart }: { live: boolean; onStart: () => void }) {
  const [current, setCurrent] = useState(0);
  const { theme } = useTheme();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const stage = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const screen = SCREENS[current];

  useEffect(() => {
    if (!stage.current) return;
    const watcher = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    watcher.observe(stage.current);
    return () => watcher.disconnect();
  }, []);

  // On bigger screens the demo is laid out at a desktop width and scaled down to fit the frame.
  const layoutWidth = width >= 1000 ? Math.max(width, 1280) : width >= 600 ? 900 : width;
  const scale = width ? width / layoutWidth : 1;

  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: SCREENS.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = (to + SCREENS.length) % SCREENS.length;
    setCurrent(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="mx-auto max-w-[400px] overflow-hidden rounded-xl border border-line bg-bg shadow-2xl shadow-black/30 md:max-w-none">
      <div className="flex h-14 items-stretch gap-4 border-b border-line bg-surface-2 px-4 sm:gap-6 sm:px-6">
        <LogoMark className="hidden h-6 w-6 shrink-0 self-center sm:block" />
        <div role="tablist" aria-label="Screens" onKeyDown={onKeyDown} className="flex gap-4 sm:gap-6">
          {SCREENS.map((s, i) => (
            <button key={s.id} ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" id={`tab-${s.id}`} aria-controls="showcase" aria-selected={i === current} tabIndex={i === current ? 0 : -1}
              onClick={() => setCurrent(i)}
              className={cn('whitespace-nowrap border-b-[3px] pt-[3px] text-sm cursor-pointer sm:text-[15px]', i === current ? 'border-brand font-semibold text-brand' : 'border-transparent text-muted hover:text-fg')}>
              {s.label}
            </button>
          ))}
        </div>
        <a href={demoUrl(screen.path)} target="_blank" rel="noopener" className="ml-auto hidden items-center gap-1.5 text-sm text-muted hover:text-fg md:flex">
          Open in a new tab <ExternalLink className="h-4 w-4" aria-hidden />
        </a>
      </div>

      <div ref={stage} role="tabpanel" id="showcase" aria-labelledby={`tab-${screen.id}`} className="relative aspect-[5/9] overflow-hidden md:aspect-[16/10]">
        <picture>
          <source media="(max-width: 767px)" srcSet={picture(screen.id, 'phone', theme)} />
          <img key={screen.id} src={picture(screen.id, 'wide', theme)} alt={`Ledgerly’s ${screen.label.toLowerCase()} page with sample data: ${screen.about}.`} className="anim-fade h-full w-full object-cover object-top" />
        </picture>
        {live ? (
          <iframe key={screen.id} src={demoUrl(screen.path)} title={`Ledgerly demo, ${screen.label.toLowerCase()} page, with sample data`}
            className="absolute left-0 top-0 origin-top-left" style={{ width: layoutWidth, height: `${100 / scale}%`, transform: `scale(${scale})` }} />
        ) : (
          <div className="absolute inset-x-0 bottom-0 flex justify-center bg-linear-to-t from-black/55 to-transparent pb-7 pt-28">
            <Button onClick={onStart} className="h-13 px-6 text-base shadow-xl shadow-black/30"><Play className="h-4 w-4 fill-current" aria-hidden /> Use it live</Button>
          </div>
        )}
      </div>
    </div>
  );
}
