/** Standard loan math, so people only need what's on their loan papers: amount borrowed, rate, term and start. */

export type LoanTerms = { original: number; ratePercent: number; termYears: number; start: string /* YYYY-MM */ };
export type LoanNow = { monthlyPayment: number; paymentsLeft: number; balance: number };

/** Whole months from the loan's start month to this month. */
export function monthsSince(start: string, today = new Date()) {
  const [y, m] = start.split('-').map(Number);
  if (!y || !m) return 0;
  return Math.max(0, (today.getFullYear() - y) * 12 + (today.getMonth() + 1 - m));
}

/** Monthly payment, payments left and balance today for a fixed-rate loan. */
export function loanToday({ original, ratePercent, termYears, start }: LoanTerms, today = new Date()): LoanNow | null {
  const n = Math.round(termYears * 12);
  if (!(original > 0) || !(n > 0) || !(ratePercent >= 0)) return null;
  const r = ratePercent / 100 / 12;
  const monthly = r === 0 ? original / n : (original * r) / (1 - Math.pow(1 + r, -n));
  const k = Math.min(monthsSince(start, today), n);
  const balance = r === 0 ? original - monthly * k : original * Math.pow(1 + r, k) - (monthly * (Math.pow(1 + r, k) - 1)) / r;
  const round = (x: number) => Math.round(x * 100) / 100;
  return { monthlyPayment: round(monthly), paymentsLeft: n - k, balance: round(Math.max(0, balance)) };
}
