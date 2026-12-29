import { Link } from 'react-router-dom';
import { cn, formatMoney } from '@/shared/utils';
import { assetType } from './assets';
import type { Asset } from './profileService';

/** A round tile for one asset. Your own open their page. */
export default function AssetBubble({ asset, clickable }: { asset: Asset; clickable: boolean }) {
  const { icon: Icon, label } = assetType(asset.type);
  const body = (
    <>
      <span className={cn('grid h-11 w-11 place-items-center rounded-full', asset.debt ? 'bg-danger-soft text-danger' : 'bg-brand-soft text-brand')}>
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <p className="mt-3 line-clamp-2 w-full break-words font-semibold leading-snug" title={asset.name}>{asset.name}</p>
      <p className="text-xs text-muted">{label}</p>
      <p className={cn('mt-1 font-bold tabular-nums', asset.debt && 'text-danger')}>{asset.debt ? '−' : ''}{formatMoney(asset.value)}</p>
    </>
  );
  const cls = 'flex min-w-0 flex-col items-center overflow-hidden rounded-[28px] border border-line bg-surface p-4 text-center';
  return clickable
    ? <Link to={`/profile/assets/${asset.id}`} className={cn(cls, 'transition hover:-translate-y-0.5 hover:shadow-md hover:shadow-black/10')}>{body}</Link>
    : <div className={cls}>{body}</div>;
}
