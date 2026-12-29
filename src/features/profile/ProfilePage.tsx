import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ImageIcon, Lock, Plus } from 'lucide-react';
import { Button, Card, Input, Sheet, Skeleton } from '@/shared/ui';
import { getApiMessage, getFieldErrors } from '@/shared/errors';
import { cn, formatDate, formatMoney } from '@/shared/utils';
import { getMyProfile } from '@/features/social/socialService';
import { FOLLOW_LABEL, assetType } from './assets';
import AssetForm from './AssetForm';
import { getShowcase, updatePhotos, type Asset, type Showcase } from './profileService';

/** Your profile at /profile, or someone else's at /people/:username. */
export default function ProfilePage() {
  const { username: param } = useParams();
  const [data, setData] = useState<Showcase | null>(null);
  const [failed, setFailed] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editingPhotos, setEditingPhotos] = useState(false);
  const [tab, setTab] = useState<'posts' | 'comments'>('posts');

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
    load(c.signal);
    return () => c.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [param]);

  if (failed) return <Card className="mx-auto max-w-3xl p-6 text-sm text-muted">We couldn’t find that profile.</Card>;
  if (!data) return <div className="mx-auto max-w-3xl space-y-4"><Skeleton className="h-48" /><Skeleton className="h-32" /></div>;

  const self = data.followStatus === 'SELF';
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card className="overflow-hidden">
        <div className="relative h-36 bg-gradient-to-br from-brand to-brand-hover sm:h-44">
          {data.backgroundUrl && <img src={data.backgroundUrl} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />}
          {self && (
            <Button size="sm" variant="secondary" className="absolute right-3 top-3" onClick={() => setEditingPhotos(true)}>
              <ImageIcon className="h-4 w-4" aria-hidden /> Edit photos
            </Button>
          )}
        </div>
        <div className="flex items-end gap-4 px-6 pb-5">
          <div className="-mt-10 h-20 w-20 shrink-0 overflow-hidden rounded-full border-4 border-surface bg-brand-soft">
            {data.avatarUrl
              ? <img src={data.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
              : <span className="grid h-full w-full place-items-center text-2xl font-bold uppercase text-brand">{data.username.slice(0, 1)}</span>}
          </div>
          <div className="min-w-0 pt-3">
            <h1 className="truncate text-xl font-extrabold tracking-tight">@{data.username}</h1>
            {!self && <span className="mt-1 inline-block rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-semibold text-muted">{FOLLOW_LABEL[data.followStatus]}</span>}
          </div>
        </div>
      </Card>

      {!data.visible ? (
        <Card className="flex items-start gap-3 p-6">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-muted" aria-hidden />
          <div>
            <h2 className="font-semibold">This account is private</h2>
            <p className="mt-0.5 text-sm text-muted">You’ll see @{data.username}’s profile once you follow each other.</p>
          </div>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Stat label="Net worth" value={data.netWorth} hiddenText="Hidden" />
            <Stat label="Spent this month" value={data.monthSpending} hiddenText="Hidden" />
          </div>

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">{self ? 'Your assets' : 'Assets'}</h2>
              {self && <Button size="sm" onClick={() => setAdding(true)}><Plus className="h-4 w-4" aria-hidden /> Add</Button>}
            </div>
            {data.assets && data.assets.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {data.assets.map((a) => <Bubble key={a.id} asset={a} clickable={self} />)}
              </div>
            ) : (
              <p className="text-sm text-muted">{self ? 'Add your savings, Roth IRA, car or home to see your net worth.' : 'Nothing shared yet.'}</p>
            )}
          </section>

          {(data.posts || data.comments) && (
            <section>
              <div role="tablist" className="mb-3 flex gap-2">
                {data.posts && <TabButton on={tab === 'posts'} onClick={() => setTab('posts')}>Posts</TabButton>}
                {data.comments && <TabButton on={tab === 'comments' || !data.posts} onClick={() => setTab('comments')}>Comments</TabButton>}
              </div>
              <Card className="divide-y divide-line">
                {tab === 'posts' && data.posts
                  ? (data.posts.length ? data.posts.map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0"><p className="truncate font-medium">{p.title}</p><p className="text-sm text-muted">{p.store} · {formatDate(p.createdAt)}</p></div>
                        {p.price != null && <p className="font-semibold tabular-nums">{formatMoney(p.price)}</p>}
                      </div>
                    )) : <p className="px-4 py-3 text-sm text-muted">No posts yet.</p>)
                  : (data.comments?.length ? data.comments.map((c) => (
                      <div key={c.id} className="px-4 py-3">
                        <p className="text-sm text-muted">On {c.postTitle} · {formatDate(c.createdAt)}</p>
                        <p className="mt-0.5">{c.body}</p>
                      </div>
                    )) : <p className="px-4 py-3 text-sm text-muted">No comments yet.</p>)}
              </Card>
            </section>
          )}

          {self && (
            <p className="text-sm text-muted">
              Only people you follow back can see your profile. Choose what they see in <Link to="/settings#privacy" className="font-semibold text-brand hover:underline">Settings</Link>.
            </p>
          )}
        </>
      )}

      <Sheet open={adding} onClose={() => setAdding(false)} title="Add an asset or debt">
        <AssetForm onSaved={() => { setAdding(false); load(); }} />
      </Sheet>
      <Sheet open={editingPhotos} onClose={() => setEditingPhotos(false)} title="Profile photos" description="Paste links to pictures that start with https://">
        <PhotosForm data={data} onSaved={(d) => { setData(d); setEditingPhotos(false); }} />
      </Sheet>
    </div>
  );
}

function Stat({ label, value, hiddenText }: { label: string; value?: number; hiddenText: string }) {
  return (
    <Card className="p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className={cn('mt-1 text-2xl font-extrabold tabular-nums', value == null && 'text-muted')}>{value == null ? hiddenText : formatMoney(value)}</p>
    </Card>
  );
}

/** A round tile for one asset. Your own open their page. */
function Bubble({ asset, clickable }: { asset: Asset; clickable: boolean }) {
  const { icon: Icon, label } = assetType(asset.type);
  const body = (
    <>
      <span className={cn('grid h-11 w-11 place-items-center rounded-full', asset.debt ? 'bg-danger-soft text-danger' : 'bg-brand-soft text-brand')}>
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <p className="mt-3 truncate font-semibold">{asset.name}</p>
      <p className="text-xs text-muted">{label}</p>
      <p className={cn('mt-1 font-bold tabular-nums', asset.debt && 'text-danger')}>{asset.debt ? '−' : ''}{formatMoney(asset.value)}</p>
    </>
  );
  const cls = 'flex flex-col items-center rounded-[28px] border border-line bg-surface p-4 text-center';
  return clickable
    ? <Link to={`/profile/assets/${asset.id}`} className={cn(cls, 'transition hover:-translate-y-0.5 hover:shadow-md hover:shadow-black/10')}>{body}</Link>
    : <div className={cls}>{body}</div>;
}

function TabButton({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" role="tab" aria-selected={on} onClick={onClick}
      className={cn('rounded-full px-4 py-1.5 text-sm font-semibold cursor-pointer', on ? 'bg-brand text-brand-fg' : 'bg-surface-2 text-muted hover:text-fg')}>
      {children}
    </button>
  );
}

function PhotosForm({ data, onSaved }: { data: Showcase; onSaved: (d: Showcase) => void }) {
  const [avatarUrl, setAvatar] = useState(data.avatarUrl ?? '');
  const [backgroundUrl, setBackground] = useState(data.backgroundUrl ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  return (
    <form className="space-y-4" noValidate onSubmit={async (e) => {
      e.preventDefault();
      setSaving(true);
      try {
        onSaved(await updatePhotos({ avatarUrl: avatarUrl.trim(), backgroundUrl: backgroundUrl.trim() }));
        toast.success('Photos saved');
      } catch (err) {
        setErrors(getFieldErrors(err));
        toast.error(getApiMessage(err, 'Couldn’t save the photos.'));
      } finally {
        setSaving(false);
      }
    }}>
      <Input label="Profile picture link" value={avatarUrl} onChange={(e) => setAvatar(e.target.value)} error={errors.avatarUrl} />
      <Input label="Background link" value={backgroundUrl} onChange={(e) => setBackground(e.target.value)} error={errors.backgroundUrl} />
      <Button type="submit" loading={saving} className="w-full">Save</Button>
    </form>
  );
}
