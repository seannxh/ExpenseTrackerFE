import type { ReactNode } from 'react';
import { cn } from '@/shared/utils';

/**
 * A button that hands over a photo of a receipt: taken now or picked on a phone, a file on a computer. It is a real
 * file input inside its label, so Tab, Enter, Space and screen readers work as for any other button.
 */
export function ReceiptButton({ name, onPhoto, disabled, className, children }: {
  /** What a screen reader calls it. */ name: string;
  onPhoto: (file: File) => void; disabled?: boolean; className?: string; children: ReactNode;
}) {
  return (
    <label title={name} className={cn('cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand', disabled && 'pointer-events-none opacity-60', className)}>
      {children}
      {/* The second type matches nothing. Without it, newer Android phones offer the gallery but not the camera. */}
      <input type="file" accept="image/*,android/force-camera-workaround" aria-label={name} disabled={disabled} className="sr-only"
        onChange={(e) => { const photo = e.target.files?.[0]; e.target.value = ''; if (photo) onPhoto(photo); }} />
    </label>
  );
}
