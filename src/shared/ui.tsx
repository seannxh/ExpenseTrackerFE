import { forwardRef, useEffect, useId, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { Eye, EyeOff, Loader2, X } from 'lucide-react';
import { control, DateField, SelectMenu, type Option } from './pickers';
import { cn } from './utils';

/* ---------------- Button ---------------- */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
};

const variants = {
  primary: 'bg-brand text-brand-fg hover:bg-brand-hover hover:-translate-y-px hover:shadow-md hover:shadow-black/10',
  secondary: 'bg-surface text-fg border border-line hover:bg-surface-2',
  ghost: 'text-muted hover:text-fg hover:bg-surface-2',
  danger: 'bg-danger text-white dark:text-brand-fg hover:opacity-90',
};
const sizes = { sm: 'h-8 px-3 text-sm gap-1.5', md: 'h-11 px-4 text-sm gap-2', lg: 'h-11 px-5 text-[15px] gap-2' };

export function Button({ variant = 'primary', size = 'md', loading, disabled, className, children, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center rounded-md font-semibold transition-[background-color,color,transform,box-shadow] duration-150 active:scale-[0.97] cursor-pointer',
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

export function Select({ label, error, ...rest }: { label: string; error?: string; disabled?: boolean; value: string; options: readonly (Option | string)[]; onChange: (value: string) => void }) {
  const id = useId();
  return <Shell label={label} error={error} id={id}><SelectMenu id={id} invalid={!!error} {...rest} /></Shell>;
}

export function DateInput({ label, error, ...rest }: { label: string; error?: string; value: string; onChange: (value: string) => void; mode?: 'date' | 'month'; required?: boolean; placeholder?: string }) {
  const id = useId();
  return <Shell label={label} error={error} id={id}><DateField id={id} label={label} invalid={!!error} {...rest} /></Shell>;
}

/* ---------------- Surfaces ---------------- */
export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('rounded-lg border border-line bg-surface', className)}>{children}</div>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden />;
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
      <div className="anim-fade absolute inset-0 bg-black/50" onClick={onClose} />
      <aside className="anim-slide absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-line bg-surface shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-5 sm:px-6">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          <button onClick={onClose} aria-label="Close" className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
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
      <div className="anim-fade absolute inset-0 bg-black/50" onClick={onCancel} />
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
