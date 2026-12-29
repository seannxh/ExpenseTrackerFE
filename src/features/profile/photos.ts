/** Crops a photo to a centered square (for the profile picture) or 3:1 band (for the cover) and shrinks it to a JPEG. */
export async function cropPhoto(file: File, kind: 'avatar' | 'cover'): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('Your browser can’t open that image. Try a JPEG or PNG.');
  }
  const ratio = kind === 'avatar' ? 1 : 3;
  const outW = kind === 'avatar' ? 512 : 1500;
  const outH = Math.round(outW / ratio);
  // The largest centered box with the right shape.
  let sw = bitmap.width;
  let sh = sw / ratio;
  if (sh > bitmap.height) { sh = bitmap.height; sw = sh * ratio; }
  const sx = (bitmap.width - sw) / 2;
  const sy = (bitmap.height - sh) / 2;
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, outW, outH);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Couldn’t read that image.'))), 'image/jpeg', 0.85));
}

/** Shrinks a photo so its long side is at most 1600 pixels, keeping its shape, and saves it as a JPEG. */
export async function shrinkPhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('Pick a photo (JPEG, PNG or WebP).');
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('Your browser can’t open that image. Try a JPEG or PNG.');
  }
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Couldn’t read that image.'))), 'image/jpeg', 0.82));
}
