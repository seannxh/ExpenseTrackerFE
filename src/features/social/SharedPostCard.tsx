import { ExternalLink, Tag } from 'lucide-react';
import { formatMoney } from '@/shared/utils';
import type { SharedPost } from './socialService';
import { handle } from './usernames';

/** A deal post inside a message. Gone or hidden posts show a short note instead. */
export function SharedPostCard({ post }: { post: SharedPost }) {
  if (!post.available) {
    return <p className="rounded-lg border border-dashed border-line px-3 py-2 text-sm text-muted">This deal is no longer available.</p>;
  }
  return (
    <div className="rounded-lg border border-line bg-bg p-3 text-fg">
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand"><Tag className="h-3.5 w-3.5" aria-hidden /> Deal{post.category ? ` · ${post.category}` : ''}</p>
      <p className="mt-1 font-semibold leading-snug">{post.title}</p>
      <p className="mt-0.5 text-sm text-muted">
        {post.store}{post.price != null ? ` · ${formatMoney(post.price)}` : ''}{post.authorUsername ? ` · by ${handle(post.authorUsername)}` : ''}
      </p>
      {post.url && (
        <a href={post.url} target="_blank" rel="noopener noreferrer nofollow" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
          Open deal <ExternalLink className="h-3.5 w-3.5" aria-hidden />
        </a>
      )}
    </div>
  );
}
