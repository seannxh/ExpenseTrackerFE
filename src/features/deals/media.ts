/** How a video link is shown: an embed we trust, or just a link when the site gives no embed for it. */
export type VideoEmbed = { site: 'YouTube' | 'TikTok' | 'Instagram'; src: string | null; tall: boolean };

const YT_ID = /^[A-Za-z0-9_-]{6,20}$/;
const IG_CODE = /^[A-Za-z0-9_-]{5,40}$/;

/** Turns a YouTube, TikTok or Instagram link into an embed address on that site's own embed host. */
export function videoEmbed(url: string | null): VideoEmbed | null {
  if (!url) return null;
  let u: URL;
  try { u = new URL(url); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const host = u.hostname.toLowerCase().replace(/^(www|m)\./, '');
  const parts = u.pathname.split('/').filter(Boolean);

  if (host === 'youtube.com' || host === 'youtu.be') {
    let id: string | null = null;
    if (host === 'youtu.be') id = parts[0] ?? null;
    else if (parts[0] === 'watch') id = u.searchParams.get('v');
    else if (['shorts', 'embed', 'live'].includes(parts[0])) id = parts[1] ?? null;
    if (!id || !YT_ID.test(id)) return { site: 'YouTube', src: null, tall: false };
    return { site: 'YouTube', src: `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0`, tall: parts[0] === 'shorts' };
  }
  if (host === 'tiktok.com' || host === 'vm.tiktok.com') {
    const i = parts.indexOf('video');
    const id = i >= 0 ? parts[i + 1] : null;
    return { site: 'TikTok', src: id && /^\d{8,25}$/.test(id) ? `https://www.tiktok.com/embed/v2/${id}` : null, tall: true };
  }
  if (host === 'instagram.com') {
    const kind = parts[0];
    const code = parts[1];
    if (['p', 'reel', 'tv'].includes(kind) && code && IG_CODE.test(code)) {
      return { site: 'Instagram', src: `https://www.instagram.com/${kind}/${code}/embed`, tall: true };
    }
    return { site: 'Instagram', src: null, tall: true };
  }
  return null;
}

const MAX_SIDE = 1440;

/** Shrinks a phone photo to a JPEG well under the server's 1.5 MB limit. */
export async function shrinkPhoto(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('Your browser can’t open that image. Try a JPEG or PNG.');
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Couldn’t read that image.'))), 'image/jpeg', 0.82));
}
