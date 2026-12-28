/** A value from SITE, or a highlighted placeholder when the owner hasn't filled it in yet. */
export function Blank({ value, label }: { value: string | null; label: string }) {
  if (value) return <>{value}</>;
  return <mark className="rounded bg-brand-soft px-1 font-semibold text-brand ring-1 ring-brand/40">[{label}]</mark>;
}
