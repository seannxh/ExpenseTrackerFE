import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Plus, Sparkles } from 'lucide-react';
import { Button, Card, Input, Sheet } from '@/shared/ui';
import { getApiMessage, getFieldErrors } from '@/shared/errors';
import { cn, formatMoney } from '@/shared/utils';
import GoalArt, { PRESETS } from './GoalArt';
import { createGoal, deleteGoal, updateGoal, type Goal } from './profileService';

/** When they'll get there, in words that keep them going. */
export function countdownText(g: Goal) {
  if (g.achievedAt || g.percent >= 100) return 'You did it. This one’s yours.';
  if (g.daysToGo == null) return 'Save a little each month and we’ll tell you when you can get it.';
  if (g.daysToGo <= 31) return `Almost there. At this pace it’s yours in ${g.daysToGo} days.`;
  if (g.daysToGo <= 365) return `At this pace you can afford it in ${g.daysToGo} days. Keep going.`;
  const years = (g.daysToGo / 365).toFixed(1);
  return `At this pace it’s about ${years} years away. Saving a bit more each month brings it closer.`;
}

/** Your savings goals with progress bars and a countdown. Only you see this tab. */
export default function GoalsTab({ goals, onChange }: { goals: Goal[]; onChange: () => void }) {
  const [editing, setEditing] = useState<Goal | 'new' | null>(null);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">Only you can see your goals.</p>
        <Button size="sm" onClick={() => setEditing('new')}><Plus className="h-4 w-4" aria-hidden /> New goal</Button>
      </div>
      {goals.length === 0 && (
        <Card className="flex flex-col items-center gap-2 p-8 text-center">
          <Sparkles className="h-6 w-6 text-brand" aria-hidden />
          <p className="font-semibold">What are you saving for?</p>
          <p className="text-sm text-muted">Add a trip, a car or a new laptop, and see how many days until it’s yours.</p>
        </Card>
      )}
      {goals.map((g) => (
        <button key={g.id} type="button" onClick={() => setEditing(g)} className="flex w-full items-stretch gap-4 overflow-hidden rounded-2xl border border-line bg-surface text-left transition hover:-translate-y-0.5 hover:shadow-md cursor-pointer">
          <GoalArt imageUrl={g.imageUrl} title={g.title} className="w-24 shrink-0 sm:w-32" />
          <div className="min-w-0 flex-1 py-3 pr-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="truncate font-bold">{g.title}</p>
              <p className="shrink-0 text-sm font-semibold tabular-nums">{g.percent}%</p>
            </div>
            <p className="text-sm text-muted tabular-nums">{formatMoney(g.savedAmount)} of {formatMoney(g.targetAmount)}</p>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={g.percent} aria-valuemin={0} aria-valuemax={100} aria-label={`${g.title} progress`}>
              <div className={cn('h-full rounded-full bg-gradient-to-r', g.percent >= 100 ? 'from-emerald-400 to-emerald-600' : 'from-brand to-amber-400')} style={{ width: `${Math.max(3, g.percent)}%` }} />
            </div>
            <p className="mt-2 text-sm font-medium">{countdownText(g)}</p>
          </div>
        </button>
      ))}
      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'New goal' : 'Edit goal'}>
        {editing !== null && <GoalForm goal={editing === 'new' ? undefined : editing} onDone={() => { setEditing(null); onChange(); }} />}
      </Sheet>
    </div>
  );
}

function GoalForm({ goal, onDone }: { goal?: Goal; onDone: () => void }) {
  const [title, setTitle] = useState(goal?.title ?? '');
  const [target, setTarget] = useState(goal ? String(goal.targetAmount) : '');
  const [saved, setSaved] = useState(goal ? String(goal.savedAmount) : '0');
  const [image, setImage] = useState(goal?.imageUrl ?? 'preset:trip');
  const [link, setLink] = useState(goal?.imageUrl?.startsWith('https://') ? goal.imageUrl : '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const body = { title, targetAmount: Number(target), savedAmount: Number(saved || 0), imageUrl: link.trim() || image };
    try {
      if (goal) await updateGoal(goal.id, body); else await createGoal(body);
      toast.success(goal ? 'Goal saved' : 'Goal added. You’ve got this.');
      onDone();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getApiMessage(err, 'Couldn’t save the goal.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Input label="What are you saving for?" placeholder="Trip to Korea" value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Cost" inputMode="decimal" placeholder="2000" value={target} onChange={(e) => setTarget(e.target.value)} error={errors.targetAmount} />
        <Input label="Saved so far" inputMode="decimal" value={saved} onChange={(e) => setSaved(e.target.value)} error={errors.savedAmount} />
      </div>
      <div>
        <p className="mb-2 text-sm font-medium">Pick a picture</p>
        <div className="grid grid-cols-4 gap-2">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" onClick={() => { setImage(`preset:${p.id}`); setLink(''); }} aria-pressed={image === `preset:${p.id}` && !link}
              className={cn('overflow-hidden rounded-xl ring-offset-2 ring-offset-surface cursor-pointer', image === `preset:${p.id}` && !link && 'ring-2 ring-brand')}>
              <GoalArt imageUrl={`preset:${p.id}`} title={p.label} className="aspect-square w-full" />
            </button>
          ))}
        </div>
      </div>
      <Input label="Or a photo link" placeholder="https://…" value={link} onChange={(e) => setLink(e.target.value)} error={errors.imageUrl} />
      <Button type="submit" loading={busy} className="w-full">{goal ? 'Save goal' : 'Add goal'}</Button>
      {goal && (
        <Button type="button" variant="ghost" className="w-full text-danger" onClick={async () => { await deleteGoal(goal.id); toast.success('Goal removed'); onDone(); }}>Remove goal</Button>
      )}
    </form>
  );
}
