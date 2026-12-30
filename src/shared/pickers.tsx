import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { calendarDays, addMonths, dayAfterKey } from './calendar';
import { useDismiss } from './useDismiss';
import { cn, formatDate, parseDate, toISODate } from './utils';

/** The look every field shares: typed, picked from a list or picked from a calendar. */
export const control =
  'w-full h-11 rounded-md border bg-surface px-3 text-base sm:text-sm font-medium text-fg placeholder:text-muted transition-colors ' +
  'focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand disabled:opacity-60';

const GAP = 6;
const EDGE = 8;

/** Opens beside its button: under it, or above when there's more room there. It floats, so a scrolling form can't cut it off. */
function Panel({ anchor, panel, height, match, children }: {
  anchor: RefObject<HTMLElement | null>; panel: RefObject<HTMLDivElement | null>; height: number; match?: boolean; children: ReactNode;
}) {
  const [style, setStyle] = useState<CSSProperties>({ left: 0, top: 0 });
  useLayoutEffect(() => {
    const place = () => {
      const a = anchor.current?.getBoundingClientRect();
      if (!a || !panel.current) return;
      const below = window.innerHeight - a.bottom - GAP - EDGE;
      const above = a.top - GAP - EDGE;
      const up = below < Math.min(height, 260) && above > below;
      const width = match ? Math.max(a.width, panel.current.offsetWidth) : panel.current.offsetWidth;
      setStyle({
        left: Math.max(EDGE, Math.min(a.left, document.documentElement.clientWidth - width - EDGE)),
        minWidth: match ? a.width : undefined,
        maxHeight: Math.min(height, up ? above : below),
        ...(up ? { bottom: window.innerHeight - a.top + GAP } : { top: a.bottom + GAP }),
      });
    };
    place();
    window.addEventListener('scroll', place, { capture: true, passive: true });
    window.addEventListener('resize', place);
    return () => { window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place); };
  }, [anchor, panel, height, match]);
  return createPortal(
    <div ref={panel} style={style} className="anim-fade fixed z-[70] max-w-[calc(100vw-1rem)] overflow-y-auto overscroll-contain rounded-lg border border-line bg-bg p-1.5 text-fg shadow-xl shadow-black/15">{children}</div>,
    anchor.current?.closest('[role="dialog"]') ?? document.body, // inside an open form, so screen readers still reach it
  );
}

export type Option = { value: string; label: string };
type Field = { id?: string; className?: string; disabled?: boolean; invalid?: boolean; 'aria-label'?: string };

/** A dropdown in Ledgerly's own look, closed and open. Arrow keys, Home, End, Enter, Escape and typing a name all work. */
export function SelectMenu({ value, options, onChange, invalid, className, ...rest }: Field & {
  value: string; options: readonly (Option | string)[]; onChange: (value: string) => void;
}) {
  const items = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
  const selected = items.findIndex((o) => o.value === value);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const listId = useId();
  useDismiss(open, () => setOpen(false), button, panel);

  const show = (at = Math.max(selected, 0)) => { setActive(at); setOpen(true); };
  const pick = (i: number) => { setOpen(false); if (items[i] && items[i].value !== value) onChange(items[i].value); };

  useEffect(() => {
    if (open) panel.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const onKeyDown = (e: KeyboardEvent) => {
    const last = items.length - 1;
    if (e.key === 'Tab') { if (open) pick(active); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const now = Date.now();
    const typing = now - typed.current.at < 700 ? typed.current.text : '';
    if (e.key.length === 1 && (e.key !== ' ' || typing)) {
      e.preventDefault();
      typed.current = { text: typing + e.key.toLowerCase(), at: now };
      const match = items.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text));
      if (match >= 0) { if (open) setActive(match); else show(match); }
      return;
    }
    const to = { ArrowDown: Math.min(active + 1, last), ArrowUp: Math.max(active - 1, 0), Home: 0, End: last }[e.key];
    if (to === undefined && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (!open) show();
    else if (to === undefined) pick(active);
    else setActive(to);
  };

  return (
    <>
      <button {...rest} ref={button} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined} aria-invalid={invalid || undefined}
        onClick={() => (open ? setOpen(false) : show())} onKeyDown={onKeyDown}
        className={cn(control, 'flex items-center justify-between gap-2 text-left cursor-pointer', invalid ? 'border-danger' : open ? 'border-brand' : 'border-line hover:bg-surface-2', className)}>
        <span className="truncate">{items[selected]?.label ?? value}</span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <Panel anchor={button} panel={panel} height={320} match>
          <ul role="listbox" id={listId} aria-label={rest['aria-label'] ?? 'Choices'}>
            {items.map((o, i) => (
              <li key={o.value} id={`${listId}-${i}`} role="option" aria-selected={i === selected} data-active={i === active || undefined}
                onPointerMove={() => i !== active && setActive(i)} onClick={() => pick(i)}
                className={cn('flex min-h-9 items-center justify-between gap-4 whitespace-nowrap rounded-md px-3 text-base font-medium cursor-pointer pointer-coarse:min-h-11 sm:text-sm', i === active && 'bg-surface-2', i === selected && 'text-brand')}>
                {o.label}{i === selected && <Check className="h-4 w-4 shrink-0" aria-hidden />}
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}

const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString('en-US', { month: 'short' }));
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const monthTitle = (iso: string) => parseDate(iso).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const arrow = 'grid h-9 w-9 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg cursor-pointer';
const cell = 'grid place-items-center rounded-md font-medium tabular-nums cursor-pointer';

/** Days of one month, with a page of months a press away. `mode="month"` stops at the month. */
function Calendar({ value, mode, onPick, onClear }: { value: string; mode: 'date' | 'month'; onPick: (value: string) => void; onClear?: () => void }) {
  const today = toISODate(new Date());
  const [day, setDay] = useState(value ? (mode === 'month' ? `${value}-01` : value) : today);
  const [byMonth, setByMonth] = useState(mode === 'month');
  const grid = useRef<HTMLDivElement>(null);
  const month = day.slice(0, 7);
  const step = byMonth ? 12 : 1;

  // The day the keyboard is on holds the focus; pressing the arrows in the header leaves it where it is.
  const follow = useRef(true);
  useEffect(() => {
    if (follow.current) grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true });
    follow.current = false;
  }, [day, byMonth]);

  const onKeyDown = (e: KeyboardEvent) => {
    const to = byMonth
      ? { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3, PageUp: -12, PageDown: 12 }[e.key]
      : dayAfterKey(day, e.key);
    if (to === undefined || to === null) return;
    e.preventDefault();
    follow.current = true;
    setDay(typeof to === 'number' ? addMonths(day, to) : to);
  };

  return (
    <div className="w-[17rem] p-1.5 text-sm">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label={byMonth ? 'Previous year' : 'Previous month'} onClick={() => setDay(addMonths(day, -step))} className={arrow}><ChevronLeft className="h-4 w-4" aria-hidden /></button>
        {byMonth ? <p aria-live="polite" className="font-semibold tabular-nums">{day.slice(0, 4)}</p> : (
          <button type="button" aria-live="polite" title="Choose another month" onClick={() => { follow.current = true; setByMonth(true); }} className="inline-flex h-9 items-center gap-1 rounded-md px-3 font-semibold hover:bg-surface-2 cursor-pointer">
            {monthTitle(day)} <ChevronDown className="h-4 w-4 text-muted" aria-hidden />
          </button>
        )}
        <button type="button" aria-label={byMonth ? 'Next year' : 'Next month'} onClick={() => setDay(addMonths(day, step))} className={arrow}><ChevronRight className="h-4 w-4" aria-hidden /></button>
      </div>

      <div ref={grid} onKeyDown={onKeyDown} role="group" aria-label={byMonth ? `Months of ${day.slice(0, 4)}` : monthTitle(day)}>
        {byMonth ? (
          <div className="grid grid-cols-3 gap-1">
            {MONTHS.map((label, i) => {
              const key = `${day.slice(0, 4)}-${String(i + 1).padStart(2, '0')}`;
              const on = value.slice(0, 7) === key;
              return (
                <button key={key} type="button" tabIndex={key === month ? 0 : -1} aria-pressed={on} aria-label={monthTitle(`${key}-01`)}
                  onClick={() => { if (mode === 'month') { onPick(key); return; } follow.current = true; setDay(`${key}-01`); setByMonth(false); }}
                  className={cn(cell, 'h-11', on ? 'bg-brand text-brand-fg' : 'hover:bg-surface-2')}>{label}</button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-7">
            {WEEKDAYS.map((d) => <span key={d} aria-hidden className="grid h-8 place-items-center text-xs text-muted">{d[0]}</span>)}
            {calendarDays(month).map((d) => (
              <button key={d} type="button" tabIndex={d === day ? 0 : -1} aria-pressed={d === value} aria-current={d === today ? 'date' : undefined}
                aria-label={parseDate(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                onClick={() => onPick(d)}
                className={cn(cell, 'h-9', d === value ? 'bg-brand text-brand-fg' : d === today ? 'text-brand ring-1 ring-inset ring-brand/50 hover:bg-surface-2' : d.startsWith(month) ? 'hover:bg-surface-2' : 'text-muted hover:bg-surface-2')}>
                {Number(d.slice(8))}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-2 flex justify-between border-t border-line pt-2">
        <button type="button" onClick={() => onPick(mode === 'month' ? today.slice(0, 7) : today)} className="h-9 rounded-md px-3 font-semibold text-brand hover:bg-surface-2 cursor-pointer">{mode === 'month' ? 'This month' : 'Today'}</button>
        {onClear && value && <button type="button" onClick={onClear} className="h-9 rounded-md px-3 font-semibold text-muted hover:bg-surface-2 hover:text-fg cursor-pointer">Clear</button>}
      </div>
    </div>
  );
}

/** Phones and tablets have a quick date wheel of their own, so it opens there. Everywhere else it's Ledgerly's calendar. */
const hasOwnPicker = () => window.matchMedia('(pointer: coarse)').matches;

/** A date ('yyyy-MM-dd') or a month ('yyyy-MM'). It looks the same everywhere; only what opens differs. */
export function DateField({ id, value, onChange, label, mode = 'date', placeholder = 'Pick a date', required, invalid, disabled, className }: {
  id?: string; value: string; onChange: (value: string) => void; label: string; mode?: 'date' | 'month'; placeholder?: string; required?: boolean; invalid?: boolean; disabled?: boolean; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const close = (refocus: boolean) => { setOpen(false); if (refocus) button.current?.focus(); };
  useDismiss(open, close, button, panel);
  const pick = (v: string) => { onChange(v); close(true); };

  const text = !value ? placeholder
    : mode === 'month' ? parseDate(`${value}-01`).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : formatDate(value);
  const box = cn(control, 'flex items-center justify-between gap-2 text-left cursor-pointer', !value && 'text-muted', invalid ? 'border-danger' : open ? 'border-brand' : 'border-line hover:bg-surface-2');
  const face = <><span className="truncate">{text}</span><CalendarDays className="h-4 w-4 shrink-0 text-muted" aria-hidden /></>;

  if (hasOwnPicker()) {
    return (
      <span className={cn('relative block rounded-md focus-within:ring-2 focus-within:ring-brand/40', className)}>
        <span aria-hidden className={box}>{face}</span>
        <input id={id} type={mode} value={value} disabled={disabled} aria-label={label} aria-invalid={invalid || undefined} onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 h-full w-full appearance-none opacity-0" />
      </span>
    );
  }
  return (
    <span className={cn('block', className)}>
      <button ref={button} id={id} type="button" disabled={disabled} aria-haspopup="dialog" aria-expanded={open} aria-label={`${label}, ${value ? text : 'not set'}`} onClick={() => setOpen(!open)} className={box}>{face}</button>
      {open && (
        <Panel anchor={button} panel={panel} height={380}>
          <div role="dialog" aria-label={label}><Calendar value={value} mode={mode} onPick={pick} onClear={required ? undefined : () => pick('')} /></div>
        </Panel>
      )}
    </span>
  );
}
