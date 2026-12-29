/*
  Small drawings made for Ledgerly. They only use the theme colours, so they follow
  cream light mode and dark mode. All of them are decoration, hidden from screen readers.
*/

/** An open ledger book on a wooden desk with a short stack of coins. For empty lists. */
export function EmptyLedgerArt({ className = 'h-28 w-auto' }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} aria-hidden>
      <rect x="10" y="98" width="180" height="10" rx="3" fill="var(--brand)" opacity=".35" />
      <path d="M40 96 L100 86 L160 96 L160 34 L100 24 L40 34 Z" fill="var(--brand)" />
      <path d="M46 92 L100 82 L100 28 L46 37 Z" fill="var(--bg)" />
      <path d="M154 92 L100 82 L100 28 L154 37 Z" fill="var(--bg)" />
      <g stroke="var(--line)" strokeWidth="2" strokeLinecap="round">
        <path d="M54 48 L92 42" /><path d="M54 58 L92 52" /><path d="M54 68 L84 63" />
        <path d="M108 42 L146 48" /><path d="M108 52 L146 58" /><path d="M108 62 L136 67" />
      </g>
      <path d="M100 28 L100 82" stroke="var(--brand)" strokeWidth="2" />
      <g fill="var(--warn)">
        <ellipse cx="172" cy="94" rx="12" ry="4" /><rect x="160" y="84" width="24" height="10" />
        <ellipse cx="172" cy="84" rx="12" ry="4" opacity=".75" />
      </g>
    </svg>
  );
}

/** A jar slowly filling with coins on a wooden shelf. For the sign-in pages. */
export function CoinJarArt({ className = 'h-36 w-auto' }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 150" className={className} aria-hidden>
      <rect x="0" y="132" width="220" height="10" rx="3" fill="var(--hero-text-muted)" opacity=".35" />
      <rect x="78" y="22" width="64" height="12" rx="4" fill="var(--hero-text-muted)" opacity=".8" />
      <path d="M72 40 Q72 34 80 34 L140 34 Q148 34 148 40 L152 120 Q152 132 140 132 L80 132 Q68 132 68 120 Z"
        fill="var(--fg)" opacity=".12" stroke="var(--hero-text-muted)" strokeWidth="3" />
      <g fill="var(--mark-edge)">
        <ellipse cx="96" cy="122" rx="12" ry="4" /><ellipse cx="122" cy="124" rx="12" ry="4" />
        <ellipse cx="108" cy="114" rx="12" ry="4" /><ellipse cx="128" cy="106" rx="12" ry="4" />
        <ellipse cx="92" cy="104" rx="12" ry="4" /><ellipse cx="112" cy="96" rx="12" ry="4" />
      </g>
      <g className="coin-drop" fill="var(--mark-edge)"><ellipse cx="110" cy="8" rx="9" ry="9" /></g>
      <path d="M176 132 L176 92 M176 104 Q164 96 162 84 Q176 86 176 100 M176 98 Q188 88 192 76 Q178 80 176 96"
        stroke="var(--success)" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".9" />
    </svg>
  );
}

/** A wooden signpost pointing two ways. For the page-not-found screen. */
export function SignpostArt({ className = 'h-32 w-auto' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 140" className={className} aria-hidden>
      <rect x="20" y="128" width="140" height="8" rx="3" fill="var(--line)" />
      <rect x="84" y="20" width="12" height="110" rx="3" fill="var(--brand)" />
      <path d="M40 34 L120 34 L134 46 L120 58 L40 58 Z" fill="var(--brand)" />
      <path d="M140 68 L60 68 L46 80 L60 92 L140 92 Z" fill="var(--brand)" opacity=".8" />
      <g stroke="var(--brand-fg)" strokeWidth="3" strokeLinecap="round" opacity=".85">
        <path d="M54 46 L104 46" /><path d="M76 80 L126 80" />
      </g>
    </svg>
  );
}
