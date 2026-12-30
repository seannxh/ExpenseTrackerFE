import { useState } from 'react';
import { ArrowBigUp, Coffee, Send, Tag } from 'lucide-react';
import { UserAvatar } from '@/features/social/Avatar';
import { Button } from '@/shared/ui';
import { cn, formatMoney } from '@/shared/utils';

const DEAL = { title: 'Coffee beans, 2.5 lb bag', store: 'Corner Market', price: 12.99 };

/** A sample post from the deals board. Sending it drops it into a chat with a friend. */
export default function ShareDemo() {
  const [voted, setVoted] = useState(false);
  const [sent, setSent] = useState(false);
  return (
    <div className="rounded-xl border border-line bg-surface-2 p-5 sm:p-7">
      <div className="rounded-lg border border-line bg-bg p-4 sm:p-5">
        <p className="flex items-center gap-3"><UserAvatar username="devon" /><span><span className="block font-semibold">@devon_budgets</span><span className="block text-sm text-muted">Groceries</span></span></p>
        <div className="mt-4 flex items-center gap-4">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-brand text-brand-fg"><Coffee className="h-8 w-8" aria-hidden /></span>
          <div><p className="text-lg font-bold leading-snug">{DEAL.title}</p><p className="text-muted">{DEAL.store}, <span className="font-semibold text-fg">{formatMoney(DEAL.price)}</span></p></div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button variant="secondary" aria-pressed={voted} onClick={() => setVoted(!voted)}><ArrowBigUp className={cn('h-5 w-5', voted && 'fill-current text-brand')} aria-hidden /> {voted ? 'Voted up' : 'Vote up'}</Button>
          <Button onClick={() => setSent(!sent)}><Send className="h-4 w-4" aria-hidden /> {sent ? 'Take it back' : 'Send to a friend'}</Button>
        </div>
      </div>
      <p className="mt-5 text-sm text-muted">A sample post and chat.</p>
      <div className="mt-3 min-h-52 space-y-3" role="log" aria-label="Sample chat">
        <p className="flex items-center gap-2 text-sm text-muted"><UserAvatar username="maya" className="h-7 w-7 text-xs" /> @maya_saves</p>
        <p className="w-fit max-w-[80%] rounded-lg bg-bg px-4 py-2.5">Have you found decent coffee for less?</p>
        {sent && (
          <>
            <div className="anim-pop ml-auto w-fit max-w-[80%] rounded-lg bg-brand px-4 py-3 text-brand-fg">
              <p className="flex items-center gap-1.5 text-sm"><Tag className="h-3.5 w-3.5" aria-hidden /> {DEAL.store}, {formatMoney(DEAL.price)}</p>
              <p className="font-semibold">{DEAL.title}</p>
            </div>
            <p className="anim-pop w-fit max-w-[80%] rounded-lg bg-bg px-4 py-2.5" style={{ animationDelay: '.5s' }}>Going there after work. Thanks!</p>
          </>
        )}
      </div>
    </div>
  );
}
