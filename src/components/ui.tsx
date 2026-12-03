import { forwardRef, useEffect, useId, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { Eye, EyeOff, Loader2, X } from 'lucide-react';
import { cn } from '../lib/utils';

/* ---------------- Button ---------------- */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
};

const variants = {
  primary: 'bg-brand text-brand-fg hover:bg-brand-hover shadow-sm',
  secondary: 'bg-surface text-fg border border-line hover:bg-surface-2',
  ghost: 'text-muted hover:text-fg hover:bg-surface-2',
  danger: 'bg-danger text-white hover:opacity-90',
};
const sizes = { sm: 'h-8 px-3 text-sm gap-1.5', md: 'h-10 px-4 text-sm gap-2', lg: 'h-11 px-5 text-[15px] gap-2' };

export function Button({ variant = 'primary', size = 'md', loading, disabled, className, children, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center rounded-lg font-medium transition-colors cursor-pointer',
        'disabled:opacity-60 disabled:cursor-not-allowed',
        variants[variant], sizes[size], className,
      )}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

/* ---------------- Fields ---------------- */
type FieldShell = { label: string; error?: string; hint?: string; id?: string };

const control =
  'w-full h-10 rounded-lg border bg-surface px-3 text-sm text-fg placeholder:text-muted/70 transition-colors ' +
  'focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand disabled:opacity-60';

function Shell({ label, error, hint, id, children }: FieldShell & { children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-fg">{label}</label>
      {children}
      {error ? (
        <p role="alert" className="mt-1.5 text-xs text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & Omit<FieldShell, 'id'> & { left?: ReactNode }>(
  function Input({ label, error, hint, left, className, ...rest }, ref) {
    const id = useId();
    return (
      <Shell label={label} error={error} hint={hint} id={id}>
        <div className="relative">
          {left && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">{left}</span>}
          <input
            ref={ref} id={id} aria-invalid={!!error}
            {...rest}
            className={cn(control, error ? 'border-danger' : 'border-line', left ? 'pl-9' : '', className)}
          />
        </div>
      </Shell>
    );
  },
);

export const PasswordInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & Omit<FieldShell, 'id'>>(
  function PasswordInput({ label, error, hint, className, ...rest }, ref) {
    const id = useId();
    const [show, setShow] = useState(false);
    return (
      <Shell label={label} error={error} hint={hint} id={id}>
        <div className="relative">
          <input
            ref={ref} id={id} aria-invalid={!!error}
            {...rest}
            type={show ? 'text' : 'password'}
            className={cn(control, 'pr-10', error ? 'border-danger' : 'border-line', className)}
          />
          <button
            type="button" onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Hide password' : 'Show password'}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-fg cursor-pointer"
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </Shell>
    );
  },
);

export function Select({ label, error, className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & Omit<FieldShell, 'id'>) {
  const id = useId();
  return (
    <Shell label={label} error={error} id={id}>
      <select id={id} {...rest} className={cn(control, 'cursor-pointer', error ? 'border-danger' : 'border-line', className)}>
        {children}
      </select>
    </Shell>
  );
}

/* ---------------- Surfaces ---------------- */
export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('rounded-xl border border-line bg-surface shadow-card', className)}>{children}</div>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden />;
}

export function Badge({ children, color }: { children: ReactNode; color: string }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
      style={{ background: `color-mix(in srgb, ${color} 14%, transparent)`, color }}
    >
      {children}
    </span>
  );
}

/* ---------------- Overlays ---------------- */
function useEscape(onClose: () => void, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, active]);
}

/** Right-hand slide-over panel (full width on phones). */
export function Sheet({ open, onClose, title, description, children }: {
  open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode;
}) {
  useEscape(onClose, open);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={title}>
      <div className="anim-fade absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="anim-slide absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-line bg-surface shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-fg cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </aside>
    </div>
  );
}

/** Centered confirmation dialog (replaces window.confirm). */
export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', loading, onConfirm, onCancel }: {
  open: boolean; title: string; message: string; confirmLabel?: string; loading?: boolean;
  onConfirm: () => void; onCancel: () => void;
}) {
  useEscape(onCancel, open);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center p-4" role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="anim-fade absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onCancel} />
      <div className="anim-pop relative w-full max-w-sm rounded-xl border border-line bg-surface p-6 shadow-2xl">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="mt-1.5 text-sm text-muted">{message}</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel}>Cancel</Button>
          <Button variant="danger" loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}
