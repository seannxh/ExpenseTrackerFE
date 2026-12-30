import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Send } from 'lucide-react';
import { Button, Input, Sheet } from '@/shared/ui';
import { Loading } from '@/shared/PageLoader';
import { getApiMessage } from '@/shared/errors';
import { getFriends, sendMessage, type Person } from './socialService';
import { handle } from './usernames';
import { UserAvatar } from './Avatar';
import { cn } from '@/shared/utils';

/**
 * "Share with a friend" for a deal post or clip. Sends the post as a card in a message, with an optional note.
 * The deals feed opens this from each post's Share button.
 */
export default function ShareSheet({ postId, postTitle, open, onClose }: { postId: number; postTitle: string; open: boolean; onClose: () => void }) {
  const [friends, setFriends] = useState<Person[] | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPicked(null);
    setNote('');
    getFriends().then(setFriends).catch(() => setFriends([]));
  }, [open]);

  const share = async () => {
    if (!picked) return;
    setSending(true);
    try {
      await sendMessage(picked, note.trim() || null, postId);
      toast.success(`Shared with ${handle(picked)}`);
      onClose();
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t share that deal.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Share with a friend" description={postTitle}>
      {friends === null ? <Loading label="Loading your friends" />
        : friends.length === 0 ? <p className="text-sm text-muted">Add friends on the Friends page to share deals with them.</p>
        : (
          <div className="space-y-4">
            <ul className="max-h-72 space-y-1 overflow-y-auto" role="listbox" aria-label="Friends">
              {friends.map((f) => (
                <li key={f.username}>
                  <button type="button" role="option" aria-selected={picked === f.username} onClick={() => setPicked(f.username)}
                    className={cn('flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-surface-2', picked === f.username && 'bg-brand-soft')}>
                    <UserAvatar username={f.username} className="h-8 w-8" />
                    <span className="font-semibold">{handle(f.username)}</span>
                  </button>
                </li>
              ))}
            </ul>
            <Input label="Add a note (optional)" value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
            <Button className="w-full" disabled={!picked} loading={sending} onClick={share}><Send className="h-4 w-4" aria-hidden /> Send{picked ? ` to ${handle(picked)}` : ''}</Button>
          </div>
        )}
    </Sheet>
  );
}
