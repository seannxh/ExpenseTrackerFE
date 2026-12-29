import { Car, Gem, Gift, GraduationCap, House, Laptop, PiggyBank, Plane, type LucideIcon } from 'lucide-react';
import { cn } from '@/shared/utils';

/** Pictures to pick for a goal when you don't have a photo. Each is an icon on its own gradient. */
export const PRESETS: { id: string; label: string; icon: LucideIcon; bg: string }[] = [
  { id: 'trip', label: 'Trip', icon: Plane, bg: 'from-sky-500 to-indigo-600' },
  { id: 'car', label: 'Car', icon: Car, bg: 'from-rose-500 to-orange-500' },
  { id: 'home', label: 'Home', icon: House, bg: 'from-emerald-500 to-teal-600' },
  { id: 'laptop', label: 'Tech', icon: Laptop, bg: 'from-slate-600 to-zinc-800' },
  { id: 'ring', label: 'Ring', icon: Gem, bg: 'from-fuchsia-500 to-pink-600' },
  { id: 'gift', label: 'Gift', icon: Gift, bg: 'from-amber-500 to-red-500' },
  { id: 'school', label: 'School', icon: GraduationCap, bg: 'from-violet-500 to-purple-700' },
  { id: 'savings', label: 'Savings', icon: PiggyBank, bg: 'from-lime-500 to-green-700' },
];

/** A goal's picture: its photo link, or the preset it picked, or a piggy bank. */
export default function GoalArt({ imageUrl, title, className }: { imageUrl: string | null; title: string; className?: string }) {
  if (imageUrl?.startsWith('https://')) {
    return <img src={imageUrl} alt={title} referrerPolicy="no-referrer" className={cn('object-cover', className)} />;
  }
  const preset = PRESETS.find((p) => `preset:${p.id}` === imageUrl) ?? PRESETS[7];
  const Icon = preset.icon;
  return (
    <div className={cn('grid place-items-center bg-gradient-to-br text-white', preset.bg, className)} role="img" aria-label={title}>
      <Icon className="h-1/3 w-1/3 drop-shadow" aria-hidden />
    </div>
  );
}
