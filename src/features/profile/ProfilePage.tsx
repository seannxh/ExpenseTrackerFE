import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Award, Camera, Lock, MessageCircle, Plus, Settings, UserCheck, UserPlus } from 'lucide-react';
import { Button, Card, Sheet } from '@/shared/ui';
import { Loading, PageLoader } from '@/shared/PageLoader';
import { getApiMessage } from '@/shared/errors';
import { cn, formatDate, formatMoney, formatMoneyShort } from '@/shared/utils';
import { getMyProfile } from '@/features/social/socialService';
import { DealPhoto } from '@/features/deals/DealMedia';
import { FOLLOW_LABEL, assetType } from './assets';
import AssetBubble from './AssetBubble';
import AssetForm from './AssetForm';
import FollowListSheet from './FollowListSheet';
import { UploadAssetPhoto } from './AssetPhoto';
import { useAssetPhoto } from './useAssetPhoto';
import GoalsTab from './GoalsTab';
import NetWorthSection, { AssetGroups } from './NetWorthSection';
import ProfileHighlights from './ProfileHighlights';
import { cropPhoto } from './photos';
import { useNetWorth } from './useNetWorth';
import { fetchPhoto, follow, getShowcase, unfollow, uploadPhoto, type Asset, type FollowListKind, type ProfilePost, type Showcase } from './profileService';

type Tab = 'posts' | 'assets' | 'goals' | 'comments';

/** Your profile at /profile, or someone else's at /people/:username. Laid out like a social profile. */
export default function ProfilePage() {
  const { username: param } = useParams();
  const [search] = useSearchParams();
  const firstTab: Tab = search.get('tab') === 'assets' ? 'assets' : 'posts';
  const [data, setData] = useState<Showcase | null>(null);
  const [failed, setFailed] = useState(false);
  const [adding, setAdding] = useState(false);
  const [tab, setTab] = useState<Tab>(firstTab);
  const [open, setOpen] = useState<{ kind: 'post'; post: ProfilePost } | { kind: 'asset'; asset: Asset } | null>(null);
  const [busy, setBusy] = useState(false);
  const [photoKey, setPhotoKey] = useState(0);
  const [peopleList, setPeopleList] = useState<FollowListKind | null>(null);
  const [posting, setPosting] = useState(false);

  const load = async (signal?: AbortSignal) => {
    try {
      const username = param ?? (await getMyProfile()).username;
      setData(await getShowcase(username, signal));
    } catch {
      if (!signal?.aborted) setFailed(true);
    }
  };
  useEffect(() => {
    const c = new AbortController();
    setData(null);
    setTab(firstTab);
    setPeopleList(null);
    load(c.signal);
    return () => c.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [param]);

  // Nothing here loads on someone else's profile, and the server only ever answers with your own.
  const own = !param || data?.followStatus === 'SELF';
  const mine = useNetWorth(own);

  // Coming back from an asset opens the Assets tab, so go straight to it.
  const tabsTop = useRef<HTMLDivElement>(null);
  const ready = data !== null && mine.worth !== null;
  useEffect(() => { if (ready && firstTab === 'assets') tabsTop.current?.scrollIntoView(); }, [ready, firstTab]);

  const addSheet = (
    <Sheet open={adding} onClose={() => setAdding(false)} title="Add an asset or debt">
      <AssetForm onSaved={() => { setAdding(false); load(); mine.reload(); }} />
    </Sheet>
  );

  if (failed) return <Card className="mx-auto max-w-3xl p-6 text-sm text-muted">We couldn’t find that profile.</Card>;
  if (!data && !(own && mine.worth)) return <PageLoader />;
  if (!data) return <div className="mx-auto max-w-3xl"><Loading label="Loading your profile" className="h-56" /><NetWorthSection mine={mine} onAdd={() => setAdding(true)} />{addSheet}</div>;

  const self = data.followStatus === 'SELF';
  const iFollow = data.followStatus === 'MUTUAL' || data.followStatus === 'YOU_FOLLOW';
  const toggleFollow = async () => {
    setBusy(true);
    try { if (iFollow) await unfollow(data.username); else await follow(data.username); await load(); }
    catch (err) { toast.error(getApiMessage(err)); }
    finally { setBusy(false); }
  };
  const upload = async (kind: 'avatar' | 'cover', file?: File) => {
    if (!file) return;
    setBusy(true);
    try { setData(await uploadPhoto(kind, await cropPhoto(file, kind))); setPhotoKey((k) => k + 1); toast.success(kind === 'avatar' ? 'Profile picture updated' : 'Cover updated'); }
    catch (err) { toast.error(getApiMessage(err, err instanceof Error ? err.message : 'Couldn’t upload that photo.')); }
    finally { setBusy(false); }
  };

  const tiles = [
    ...(data.assets ?? []).filter((a) => a.imageUrl || a.photoUpdatedAt).map((a) => ({ key: `a${a.id}`, node: <AssetTile asset={a} username={data.username} />, onClick: () => setOpen({ kind: 'asset', asset: a }) })),
    ...(data.posts ?? []).map((p) => ({ key: `p${p.id}`, node: <PostTile post={p} />, onClick: () => setOpen({ kind: 'post', post: p }) })),
  ];
  const tabs: { id: Tab; label: string; show: boolean }[] = [
    { id: 'posts', label: 'Posts', show: true },
    { id: 'assets', label: 'Assets', show: true },
    { id: 'goals', label: 'Goals', show: self },
    { id: 'comments', label: 'Comments', show: Boolean(data.comments) },
  ];

  return (
    <div className="mx-auto max-w-3xl">
      <section className="overflow-hidden rounded-3xl border border-line bg-surface shadow-sm">
        <Cover data={data} self={self} photoKey={photoKey} onPick={(f) => upload('cover', f)} />
        <div className="relative px-5 pb-6 sm:px-8">
          <div className="-mt-14 flex items-end justify-between gap-3 sm:-mt-16">
            <Avatar data={data} self={self} photoKey={photoKey} onPick={(f) => upload('avatar', f)} />
            <div className="flex gap-2 pb-1">
              {self ? (
                <Link to="/settings#privacy" aria-label="Privacy settings" className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface hover:bg-surface-2"><Settings className="h-4 w-4" aria-hidden /></Link>
              ) : (
                <>
                  <Button className="rounded-full" variant={iFollow ? 'secondary' : 'primary'} loading={busy} onClick={toggleFollow}>
                    {iFollow ? <><UserCheck className="h-4 w-4" aria-hidden /> Following</> : <><UserPlus className="h-4 w-4" aria-hidden /> {data.followStatus === 'FOLLOWS_YOU' ? 'Follow back' : 'Follow'}</>}
                  </Button>
                  {data.visible && <Link to={`/messages/${data.username}`} aria-label="Message" className="grid h-11 w-11 place-items-center rounded-full border border-line bg-surface hover:bg-surface-2"><MessageCircle className="h-4 w-4" aria-hidden /></Link>}
                </>
              )}
            </div>
          </div>

          <div className="mt-3">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">@{data.username}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              {data.level && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-brand px-3 py-1 text-xs font-bold text-white shadow-sm">
                  <Award className="h-3.5 w-3.5" aria-hidden /> Level {data.level.number} · {data.level.name}
                </span>
              )}
              {!self && <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-muted">{FOLLOW_LABEL[data.followStatus]}</span>}
            </div>
          </div>

          {data.visible && (
            <dl className="mt-5 grid grid-cols-3 gap-2 text-center sm:grid-cols-5">
              <Stat label="Followers" value={String(data.followers ?? 0)} onClick={() => setPeopleList('followers')} />
              <Stat label="Following" value={String(data.following ?? 0)} onClick={() => setPeopleList('following')} />
              <Stat label="Posts" value={String(data.posts?.length ?? 0)} />
              {data.percentSaved != null && <Stat label="Saved this month" value={`${data.percentSaved}%`} highlight />}
              {data.netWorth != null && <Stat label="Net worth" value={formatMoneyShort(self && mine.worth ? mine.worth.netWorth : data.netWorth)} />}
            </dl>
          )}

          {data.badges && data.badges.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Badges">
              {data.badges.map((b) => <li key={b.id} title={b.description} className="rounded-full border border-line bg-surface-2 px-3 py-1 text-xs font-semibold">{b.name}</li>)}
            </ul>
          )}
          {self && data.level?.nextAt != null && (
            <p className="mt-3 text-xs text-muted">Keep saving every month to reach the next level. Levels go by habits, not by how much you have.</p>
          )}
        </div>
      </section>

      {!data.visible ? (
        <Card className="mt-6 flex items-start gap-3 p-6">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-muted" aria-hidden />
          <div>
            <h2 className="font-semibold">This account is private</h2>
            <p className="mt-0.5 text-sm text-muted">Follow each other to see @{data.username}’s posts, goals and assets.</p>
          </div>
        </Card>
      ) : (
        <>
          {self && <NetWorthSection mine={mine} onAdd={() => setAdding(true)} />}
          {self && <ProfileHighlights goals={data.goals ?? []} onOpenGoals={() => setTab('goals')} />}
          <div ref={tabsTop} className="scroll-mt-20" />
          <div role="tablist" className="sticky top-16 z-10 mt-6 flex gap-1 border-b border-line bg-bg sm:top-18">
            {tabs.filter((t) => t.show).map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
                className={cn('-mb-px flex-1 border-b-2 px-3 py-3 text-sm font-semibold cursor-pointer', tab === t.id ? 'border-brand text-fg' : 'border-transparent text-muted hover:text-fg')}>
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-4">
            {tab === 'posts' && self && (
              <div className="mb-3 flex justify-end"><Button size="sm" onClick={() => setPosting(true)}><Plus className="h-4 w-4" aria-hidden /> Add</Button></div>
            )}
            {tab === 'posts' && (tiles.length ? (
              <div className="grid grid-cols-3 gap-1 sm:gap-2">
                {tiles.map((t) => (
                  <button key={t.key} type="button" onClick={t.onClick} className="group relative aspect-square overflow-hidden rounded-lg bg-surface-2 cursor-pointer sm:rounded-xl">{t.node}</button>
                ))}
              </div>
            ) : <Empty>{self ? 'Post a deal, or add a photo to your home or car, and it shows here. Tap Add to start.' : 'No posts yet.'}</Empty>)}

            {tab === 'assets' && (
              <>
                {self && <div className="mb-3 flex justify-end"><Button size="sm" onClick={() => setAdding(true)}><Plus className="h-4 w-4" aria-hidden /> Add</Button></div>}
                {self ? <AssetGroups items={mine.worth?.assets ?? data.assets ?? []} /> : data.assets?.length
                  ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{data.assets.map((a) => <AssetBubble key={a.id} asset={a} clickable={false} />)}</div>
                  : <Empty>Nothing shared yet.</Empty>}
              </>
            )}

            {tab === 'goals' && self && <GoalsTab goals={data.goals ?? []} onChange={() => load()} />}

            {tab === 'comments' && (
              <Card className="divide-y divide-line">
                {data.comments?.length ? data.comments.map((c) => (
                  <div key={c.id} className="px-4 py-3">
                    <p className="text-sm text-muted">On {c.postTitle} · {formatDate(c.createdAt)}</p>
                    <p className="mt-0.5">{c.body}</p>
                  </div>
                )) : <p className="px-4 py-3 text-sm text-muted">No comments yet.</p>}
              </Card>
            )}
          </div>
        </>
      )}

      {addSheet}
      <Sheet open={open !== null} onClose={() => setOpen(null)} title={open?.kind === 'post' ? open.post.title : open?.kind === 'asset' ? open.asset.name : ''}>
        {open?.kind === 'post' && (
          <div className="space-y-3">
            {open.post.hasImage && <DealPhoto id={open.post.id} alt={open.post.title} />}
            <p className="text-sm text-muted">{open.post.store} · {formatDate(open.post.createdAt)}</p>
            {open.post.price != null && <p className="text-2xl font-extrabold tabular-nums">{formatMoney(open.post.price)}</p>}
            <Link to="/deals" className="inline-block text-sm font-semibold text-brand hover:underline">See it in Deals</Link>
          </div>
        )}
        {open?.kind === 'asset' && (
          <div className="space-y-3">
            <AssetPicture asset={open.asset} username={data.username} className="w-full rounded-lg object-cover" />
            <p className="text-sm text-muted">{[assetType(open.asset.type).label, open.asset.purchaseYear, open.asset.color].filter(Boolean).join(' · ')}</p>
            <p className="text-2xl font-extrabold tabular-nums">{formatMoney(open.asset.value)}</p>
            {self && <Link to={`/profile/assets/${open.asset.id}`} className="inline-block text-sm font-semibold text-brand hover:underline">Open details</Link>}
          </div>
        )}
      </Sheet>
      <Sheet open={posting} onClose={() => setPosting(false)} title="Add to your posts">
        <PostChooser assets={data.assets ?? []} onAddAsset={() => { setPosting(false); setAdding(true); }}
          onUploaded={() => { setPosting(false); load(); }} />
      </Sheet>
      <FollowListSheet username={data.username} kind={data.visible ? peopleList : null} onClose={() => setPeopleList(null)} />
    </div>
  );
}

/** Loads an uploaded photo with the sign-in token. Null while loading or when there isn't one. */
function usePhoto(username: string, kind: 'avatar' | 'cover', has: boolean | undefined, key: number) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!has) { setSrc(null); return; }
    let url: string | null = null;
    let live = true;
    fetchPhoto(username, kind).then((b) => { url = URL.createObjectURL(b); if (live) setSrc(url); }).catch(() => live && setSrc(null));
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [username, kind, has, key]);
  return src;
}

function PickButton({ label, onPick, className, children }: { label: string; onPick: (f?: File) => void; className: string; children: ReactNode }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" aria-label={label} title={label} onClick={() => input.current?.click()} className={className}>{children}</button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1}
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; onPick(f); }} />
    </>
  );
}

function Cover({ data, self, photoKey, onPick }: { data: Showcase; self: boolean; photoKey: number; onPick: (f?: File) => void }) {
  const uploaded = usePhoto(data.username, 'cover', data.coverPhoto, photoKey);
  const src = uploaded ?? data.backgroundUrl;
  return (
    <div className="relative h-40 overflow-hidden sm:h-52">
      {src ? <img src={src} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : (
        // A warm wood-toned default with soft light spots.
        <div className="h-full w-full bg-[radial-gradient(circle_at_12%_18%,#ffffff33,transparent_9rem),radial-gradient(circle_at_80%_95%,#fde68a4d,transparent_10rem),linear-gradient(to_bottom_right,#5a341e,#9c4a1a,#d98b3a)]" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
      {self && (
        <PickButton label="Change cover photo" onPick={onPick} className="absolute right-3 top-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-black/55 px-3 text-sm font-semibold text-white hover:bg-black/60 cursor-pointer">
          <Camera className="h-4 w-4" aria-hidden /> Cover
        </PickButton>
      )}
    </div>
  );
}

function Avatar({ data, self, photoKey, onPick }: { data: Showcase; self: boolean; photoKey: number; onPick: (f?: File) => void }) {
  const uploaded = usePhoto(data.username, 'avatar', data.avatarPhoto, photoKey);
  const src = uploaded ?? data.avatarUrl;
  return (
    <div className="relative z-10 shrink-0">
      <div className="h-28 w-28 overflow-hidden rounded-full bg-surface p-1 shadow-xl ring-1 ring-black/5 sm:h-32 sm:w-32">
        {src ? <img src={src} alt={`@${data.username}`} referrerPolicy="no-referrer" className="h-full w-full rounded-full object-cover" /> : (
          <span className="grid h-full w-full place-items-center rounded-full bg-gradient-to-br from-amber-400 via-brand to-[#5a341e] text-4xl font-extrabold uppercase text-white">{data.username.slice(0, 1)}</span>
        )}
      </div>
      {self && (
        <PickButton label="Change profile picture" onPick={onPick} className="absolute bottom-1 right-1 grid h-9 w-9 place-items-center rounded-full border-2 border-surface bg-brand text-brand-fg shadow-md hover:bg-brand-hover cursor-pointer">
          <Camera className="h-4 w-4" aria-hidden />
        </PickButton>
      )}
    </div>
  );
}

function Stat({ label, value, highlight, onClick }: { label: string; value: string; highlight?: boolean; onClick?: () => void }) {
  const body = (
    <>
      <dd className={cn('text-xl font-extrabold tabular-nums', highlight && 'text-success')}>{value}</dd>
      <dt className="text-xs text-muted">{label}</dt>
    </>
  );
  if (!onClick) return <div className="rounded-2xl bg-surface-2 px-2 py-3">{body}</div>;
  return (
    <div className="rounded-2xl bg-surface-2">
      <button type="button" onClick={onClick} aria-label={`${value} ${label}, show the list`}
        className="w-full rounded-2xl px-2 py-3 hover:bg-line/40 cursor-pointer">{body}</button>
    </div>
  );
}

/** An asset's uploaded photo, or its photo link. */
function AssetPicture({ asset, username, className }: { asset: Asset; username: string; className: string }) {
  const src = useAssetPhoto(asset, username);
  return src ? <img src={src} alt={asset.name} referrerPolicy="no-referrer" className={className} /> : null;
}

/** The Add sheet on your own Posts tab: a photo for a home or car, or a deal. */
function PostChooser({ assets, onAddAsset, onUploaded }: { assets: Asset[]; onAddAsset: () => void; onUploaded: () => void }) {
  const homesAndCars = assets.filter((a) => a.type === 'HOME' || a.type === 'VEHICLE');
  return (
    <div className="space-y-6">
      <section>
        <h3 className="font-semibold">Photo of your home or car</h3>
        {homesAndCars.length ? (
          <ul className="mt-3 divide-y divide-line">
            {homesAndCars.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2">
                <span className="truncate text-sm font-medium">{a.name}</span>
                <UploadAssetPhoto asset={a} onUploaded={onUploaded} />
              </li>
            ))}
          </ul>
        ) : (
          <>
            <p className="mt-1 text-sm text-muted">Add your home or car first, then give it a photo.</p>
            <Button size="sm" variant="secondary" className="mt-3" onClick={onAddAsset}><Plus className="h-4 w-4" aria-hidden /> Add a home or car</Button>
          </>
        )}
      </section>
      <section>
        <h3 className="font-semibold">A deal</h3>
        <p className="mt-1 text-sm text-muted">Share a good price you found. It shows on your profile and in Deals.</p>
        <Link to="/deals?compose=1" className="mt-3 inline-flex min-h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:opacity-90">Post a deal</Link>
      </section>
    </div>
  );
}

function AssetTile({ asset, username }: { asset: Asset; username: string }) {
  return (
    <>
      <AssetPicture asset={asset} username={username} className="h-full w-full object-cover transition group-hover:scale-105" />
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 pb-1.5 pt-6 text-left text-xs font-semibold text-white">{asset.name}</span>
    </>
  );
}

function PostTile({ post }: { post: ProfilePost }) {
  return (
    <>
      {post.hasImage ? <DealPhoto id={post.id} alt={post.title} className="h-full rounded-none border-0 transition group-hover:scale-105" /> : (
        <div className="flex h-full w-full flex-col justify-end bg-gradient-to-br from-brand-soft to-surface-2 p-2 text-left">
          <p className="line-clamp-3 text-xs font-bold sm:text-sm">{post.title}</p>
        </div>
      )}
      {post.price != null && <span className="absolute left-1.5 top-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-bold text-white">{formatMoneyShort(post.price)}</span>}
    </>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-muted">{children}</p>;
}
