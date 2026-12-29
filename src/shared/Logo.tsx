/**
 * The Ledgerly mark: a wooden tile with an L drawn like a ledger column and its total line,
 * and a gold coin at the top. It uses the theme colours, so it follows light and dark mode.
 * public/favicon.svg is the same drawing with fixed colours.
 */
export function LogoMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="8" fill="var(--brand)" />
      <path d="M9.5 7h4.5v13.5h8.5V25h-13z" fill="var(--brand-fg)" />
      <circle cx="22" cy="10.5" r="3.5" fill="var(--mark-edge)" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo inline-flex items-center gap-2" translate="no">
      <LogoMark className="logo-mark h-7 w-7" />
      <span className="text-xl font-extrabold tracking-tight text-brand">Ledgerly</span>
    </span>
  );
}
