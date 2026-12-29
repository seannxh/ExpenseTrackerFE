import type { Deal } from '@/features/deals/dealService';
import type { Goal } from './profileService';

/** When they'll get there, in words that keep them going. */
export function countdownText(g: Goal) {
  if (g.achievedAt || g.percent >= 100) return 'You did it. This one’s yours.';
  if (g.daysToGo == null) return 'Save a little each month and we’ll tell you when you can get it.';
  if (g.daysToGo <= 31) return `Almost there. At this pace it’s yours in ${g.daysToGo} days.`;
  if (g.daysToGo <= 365) return `At this pace you can afford it in ${g.daysToGo} days. Keep going.`;
  const years = (g.daysToGo / 365).toFixed(1);
  return `At this pace it’s about ${years} years away. Saving a bit more each month brings it closer.`;
}

/** Words that say what a goal is about, for matching deals to it. */
const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3);

/** Deals that match your goals' words first, then the top deals. */
export function pickDeals(deals: Deal[], goals: Goal[], count = 4) {
  const wanted = new Set(goals.flatMap((g) => words(g.title)));
  const score = (d: Deal) => words(`${d.title} ${d.category} ${d.store}`).filter((w) => wanted.has(w)).length;
  return [...deals].sort((a, b) => score(b) - score(a)).slice(0, count);
}
