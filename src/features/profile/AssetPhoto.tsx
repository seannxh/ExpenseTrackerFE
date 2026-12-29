import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Camera } from 'lucide-react';
import { Button } from '@/shared/ui';
import { getApiMessage } from '@/shared/errors';
import { shrinkPhoto } from './photos';
import { uploadAssetPhoto, type Asset } from './profileService';

/** A button that picks a photo from the phone or computer, shrinks it and saves it on the asset. */
export function UploadAssetPhoto({ asset, onUploaded, label, variant = 'secondary', className }: {
  asset: Asset; onUploaded: (a: Asset) => void; label?: string; variant?: 'primary' | 'secondary' | 'ghost'; className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      const saved = await uploadAssetPhoto(asset.id, await shrinkPhoto(file));
      toast.success('Photo added');
      onUploaded(saved);
    } catch (err) {
      toast.error(err instanceof Error && !('isAxiosError' in err) ? err.message : getApiMessage(err, 'We couldn’t save that photo.'));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };
  return (
    <>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      <Button type="button" size="sm" variant={variant} loading={busy} className={className} onClick={() => input.current?.click()}>
        <Camera className="h-4 w-4" aria-hidden /> {label ?? (asset.photoUpdatedAt ? 'Change photo' : 'Upload a photo')}
      </Button>
    </>
  );
}
