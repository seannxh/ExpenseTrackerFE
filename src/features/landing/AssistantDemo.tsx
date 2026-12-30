import { useEffect, useState } from 'react';
import { Utensils } from 'lucide-react';
import { Button } from '@/shared/ui';
import { sumMoney } from '@/shared/money';
import { categoryMeta, cn, familyColor, formatMoney } from '@/shared/utils';
import { reducedMotion, useSeen } from './useSeen';

type Row = { title: string; day: string; amount: number; category: string };

const DINING: Row[] = [
  { title: 'Birthday dinner for Mei', day: 'the 9th', amount: 118.5, category: 'Dining Out' },
  { title: 'Tapas with the team', day: 'the 2nd', amount: 46.2, category: 'Dining Out' },
  { title: 'Noodle bar', day: 'the 11th', amount: 23.75, category: 'Dining Out' },
  { title: 'Coffee and a bagel', day: 'the 12th', amount: 8.15, category: 'Dining Out' },
];
const SUBSCRIPTIONS: Row[] = [
  { title: 'Film streaming', day: 'the 8th', amount: 15.99, category: 'Subscriptions' },
  { title: 'Music streaming', day: 'the 12th', amount: 10.99, category: 'Subscriptions' },
  { title: 'Cloud storage', day: 'the 19th', amount: 2.99, category: 'Subscriptions' },
];
const total = (rows: Row[]) => formatMoney(sumMoney(rows, (r) => r.amount));

const TALKS: { ask: string; answer: string; rows?: Row[] }[] = [
  { ask: 'How much did I spend on dining out?', answer: `You spent ${total(DINING)} on dining out this month, across ${DINING.length} expenses.`, rows: DINING },
  { ask: 'What subscriptions do I have?', answer: `You have ${SUBSCRIPTIONS.length} subscriptions this month, ${total(SUBSCRIPTIONS)} in total.`, rows: SUBSCRIPTIONS },
  { ask: 'I spent $12 on lunch', answer: 'Here’s what I have. Save it if it looks right.' },
];

/** The assistant with three exchanges written in advance. It looks and behaves like the panel in the app. */
export default function AssistantDemo() {
  const { ref, seen } = useSeen<HTMLDivElement>();
  const [current, setCurrent] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [lunch, setLunch] = useState<'open' | 'saved' | 'discarded'>('open');
  const talk = TALKS[current];

  useEffect(() => {
    if (!seen || answered) return;
    const timer = setTimeout(() => setAnswered(true), reducedMotion() ? 0 : 1100);
    return () => clearTimeout(timer);
  }, [seen, answered, current]);

  const ask = (i: number) => { setCurrent(i); setAnswered(false); setLunch('open'); };

  return (
    <div ref={ref} className="overflow-hidden rounded-xl border border-line bg-surface-2">
      <div className="min-h-[400px] p-5 text-[15px] leading-relaxed sm:p-7" role="log" aria-live="polite">
        <p key={current} className="anim-pop ml-auto w-fit rounded-lg bg-brand px-4 py-2.5 text-brand-fg">{talk.ask}</p>
        {!answered ? <p className="mt-5 text-muted">Looking through your expenses…</p> : (
          <div className="anim-pop mt-5">
            <p>{talk.answer}</p>
            {talk.rows ? (
              <>
                <p className="mb-2 mt-5 text-sm font-semibold">Behind that answer</p>
                <ul>
                  {talk.rows.map((r) => {
                    const { icon: Icon, family } = categoryMeta(r.category);
                    return (
                      <li key={r.title} className="row-mark flex min-h-13 items-center gap-3 border-b border-line px-3">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-white" style={{ background: familyColor(family) }}><Icon className="h-[18px] w-[18px]" aria-hidden /></span>
                        <span className="min-w-0 flex-1 truncate font-medium">{r.title}</span>
                        <span className="hidden text-sm sm:block">{r.day}</span>
                        <span className="min-w-20 text-right font-semibold tabular-nums">{formatMoney(r.amount)}</span>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <div className="mt-4 rounded-lg bg-bg p-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-8 w-8 place-items-center rounded-md text-white" style={{ background: familyColor('food') }}><Utensils className="h-[18px] w-[18px]" aria-hidden /></span>
                  <p className="flex-1 font-semibold">Lunch</p>
                  <p className="text-lg font-bold tabular-nums">{formatMoney(12)}</p>
                </div>
                <p className="mt-1 text-sm text-muted">Dining Out, today</p>
                {lunch === 'open' ? (
                  <div className="mt-4 flex gap-2">
                    <Button onClick={() => setLunch('saved')} className="flex-1">Save expense</Button>
                    <Button variant="secondary" onClick={() => setLunch('discarded')}>Discard</Button>
                  </div>
                ) : <p className="mt-3 text-sm font-semibold">{lunch === 'saved' ? 'Saved to your expenses' : 'Discarded. Nothing was saved.'}</p>}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="border-t border-line p-5 sm:px-7">
        <p className="text-sm text-muted">Pick a question. These answers are samples, written in advance.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {TALKS.map((t, i) => (
            <button key={t.ask} type="button" onClick={() => ask(i)} aria-pressed={i === current}
              className={cn('min-h-11 rounded-md border px-3.5 text-left text-sm font-medium cursor-pointer', i === current ? 'border-brand bg-brand-soft text-fg' : 'border-line bg-bg hover:border-muted')}>
              {t.ask}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
