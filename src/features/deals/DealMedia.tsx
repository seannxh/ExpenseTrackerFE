import { useEffect, useState } from 'react';
import { ExternalLink, PlayCircle } from 'lucide-react';
import { cn } from '@/shared/utils';
import { fetchDealImage } from './dealService';
import { videoEmbed } from './media';

/** The deal's photo. Fetched with the sign-in token, so it can't be a plain <img src>. */
export function DealPhoto({ id, alt, className }: { id: number; alt: string; className?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let url: string | null = null;
    let live = true;
    fetchDealImage(id)
      .then((blob) => { url = URL.createObjectURL(blob); if (live) setSrc(url); })
      .catch(() => live && setFailed(true));
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [id]);
  if (failed) return null;
  if (!src) return <div className={cn('skeleton aspect-[4/3] w-full rounded-lg', className)} aria-hidden />;
  return <img src={src} alt={alt} className={cn('w-full rounded-lg border border-line object-cover', className)} />;
}

/** A YouTube, TikTok or Instagram video, embedded from that site. Links without an embed show as a link. */
export function DealVideo({ url, title, fill }: { url: string; title: string; fill?: boolean }) {
  const embed = videoEmbed(url);
  if (!embed) return null;
  if (!embed.src) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer nofollow ugc" className="flex items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-3 text-sm font-semibold text-brand hover:underline">
        <PlayCircle className="h-5 w-5" aria-hidden /> Watch on {embed.site} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
      </a>
    );
  }
  return (
    <div className={cn('overflow-hidden rounded-lg border border-line bg-black', fill ? 'h-full w-full' : embed.tall ? 'mx-auto aspect-[9/16] max-h-[560px]' : 'aspect-video w-full')}>
      <iframe
        src={embed.src}
        title={`${embed.site} video: ${title}`}
        className="h-full w-full"
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
        allow="encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
    </div>
  );
}
