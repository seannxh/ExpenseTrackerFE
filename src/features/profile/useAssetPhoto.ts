import { useEffect, useState } from 'react';
import { fetchAssetPhoto, type Asset } from './profileService';

/** The picture to show for an asset: its uploaded photo when it has one, otherwise its photo link. */
export function useAssetPhoto(asset: Asset | null | undefined, username?: string) {
  const [src, setSrc] = useState<string | null>(null);
  const id = asset?.id;
  const version = asset?.photoUpdatedAt;
  useEffect(() => {
    if (!id || !version) { setSrc(null); return; }
    let url: string | null = null;
    let live = true;
    fetchAssetPhoto(id, username).then((b) => { url = URL.createObjectURL(b); if (live) setSrc(url); }).catch(() => live && setSrc(null));
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [id, version, username]);
  return src ?? asset?.imageUrl ?? null;
}
