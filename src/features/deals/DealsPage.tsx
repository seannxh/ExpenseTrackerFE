import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ImagePlus, Loader2, PenSquare, PlaySquare, ShieldCheck, UserX, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button, ConfirmDialog, Input, Select, Sheet, Skeleton } from '@/shared/ui';
import { CATEGORIES, cn } from '@/shared/utils';
import { getApiMessage, getFieldErrors } from '@/shared/errors';
import DealCard from './DealCard';
import VideoFeed from './VideoFeed';
import { shrinkPhoto } from './media';
import {
  REPORT_REASONS, blockAuthor, blockReplyAuthor, createDeal, deleteDeal, getBlocked, getDeals, getFollowingDeals, getReviewAccess, getSaved,
  reportDeal, reportReply, unblock, uploadDealImage,
  type BlockedUser, type Deal, type DealChannel, type DealSort, type ReportReason, type Target,
} from './dealService';

type Tab = DealSort | 'following' | 'saved';

/** The deals board: a feed of posts people share, like a timeline on X. */
export default function DealsPage() {
  const [sort, setSort] = useState<Tab>('new');
  const [category, setCategory] = useState('');
  const [deals, setDeals] = useState<Deal[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [last, setLast] = useState(true);
  /** Bumped on every fresh load, so a slow page from the old tab or filter is dropped. */
  const generation = useRef(0);
  const sentinel = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');
  const [composing, setComposing] = useState(false);
  const [reporting, setReporting] = useState<Target | null>(null);
  const [blocking, setBlocking] = useState<Target | null>(null);
  const [videos, setVideos] = useState(false);
  const [reviewer, setReviewer] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [deleting, setDeleting] = useState<Deal | null>(null);
  const [busy, setBusy] = useState(false);
  const [blockedOpen, setBlockedOpen] = useState(false);

  const load = useCallback(async () => {
    const gen = ++generation.current;
    setLoading(true);
    setError('');
    try {
      const res = sort === 'saved' ? await getSaved() : sort === 'following' ? await getFollowingDeals() : await getDeals(sort, category);
      if (gen !== generation.current) return;
      setDeals(res.content);
      setCursor(res.nextCursor);
      setLast(res.last || !res.nextCursor);
    } catch (err) {
      if (gen === generation.current) setError(getApiMessage(err, 'Couldn’t load deals.'));
    } finally {
      if (gen === generation.current) setLoading(false);
    }
  }, [sort, category]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { getReviewAccess().then(setReviewer).catch(() => setReviewer(false)); }, []);

  const loadMore = useCallback(async () => {
    if (more || last || !cursor) return;
    const gen = generation.current;
    setMore(true);
    try {
      const res = sort === 'saved' ? await getSaved(cursor) : sort === 'following' ? await getFollowingDeals(cursor) : await getDeals(sort, category, cursor);
      if (gen !== generation.current) return;
      // Top can still send a repeat when scores move between pages, so drop any deal already shown.
      setDeals((d) => [...d, ...res.content.filter((n) => !d.some((o) => o.id === n.id))]);
      setCursor(res.nextCursor);
      setLast(res.last || !res.nextCursor);
    } catch (err) {
      if (gen === generation.current) toast.error(getApiMessage(err, 'Couldn’t load more deals.'));
    } finally {
      if (gen === generation.current) setMore(false);
    }
  }, [more, last, cursor, sort, category]);

  // Infinite scroll: load the next page when the end of the list comes near, like a timeline on X.
  useEffect(() => {
    const el = sentinel.current;
    if (!el || last || loading) return;
    const io = new IntersectionObserver((entries) => { if (entries[0]?.isIntersecting) loadMore(); }, { rootMargin: '600px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [last, loading, loadMore]);

  const replace = (next: Deal) => setDeals((d) => d.map((x) => (x.id === next.id ? next : x)));

  const confirmBlock = async () => {
    if (!blocking) return;
    setBusy(true);
    try {
      if (blocking.kind === 'post') await blockAuthor(blocking.id);
      else await blockReplyAuthor(blocking.id);
      // Posts carry no author id, so let the server hide them: reload the feed and any open replies.
      setReloadKey((k) => k + 1);
      toast.success(`You won’t see deals from ${blocking.authorName} anymore.`);
      setBlocking(null);
      await load();
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t block them.'));
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteDeal(deleting.id);
      setDeals((d) => d.filter((x) => x.id !== deleting.id));
      setDeleting(null);
      toast.success('Deal deleted');
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t delete that deal.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Deals</h1>
          <p className="mt-1 text-[15px] text-muted">Deals people found, online and in store.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setVideos(true)}><PlaySquare className="h-4 w-4" aria-hidden /> Videos</Button>
          <Button onClick={() => setComposing(true)}><PenSquare className="h-4 w-4" aria-hidden /> Share a deal</Button>
        </div>
      </div>

      <div className="sticky top-[104px] z-10 mt-6 flex items-center gap-2 border-b border-line bg-bg sm:top-18">
        {(['new', 'top', 'following', 'saved'] as const).map((s) => (
          <button key={s} onClick={() => setSort(s)} aria-pressed={sort === s}
            className={cn('h-12 border-b-[3px] px-3 text-[15px] cursor-pointer', sort === s ? 'border-brand font-semibold text-brand' : 'border-transparent text-muted hover:text-fg')}>
            {s === 'new' ? 'New' : s === 'top' ? 'Top' : s === 'following' ? 'Following' : 'Saved'}
          </button>
        ))}
        <label className={cn('ml-auto flex items-center gap-2 text-sm text-muted', (sort === 'saved' || sort === 'following') && 'invisible')}>
          <span className="sr-only sm:not-sr-only">Category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="h-9 rounded-md border border-line bg-surface px-2 text-sm text-fg cursor-pointer">
            <option value="">All</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
      </div>

      {loading ? (
        <div className="space-y-6 py-6" aria-busy>{[0, 1, 2].map((i) => <Skeleton key={i} className="h-36 w-full" />)}</div>
      ) : error ? (
        <div className="py-12 text-center">
          <p className="text-muted">{error}</p>
          <Button variant="secondary" className="mt-4" onClick={load}>Try again</Button>
        </div>
      ) : deals.length === 0 ? (
        <div className="py-16 text-center">
          {sort === 'following' ? (
            <>
              <p className="text-lg font-semibold">No deals from people you follow</p>
              <p className="mt-1 text-muted">Tap someone’s @username on a deal and follow them to see their deals here.</p>
            </>
          ) : sort === 'saved' ? (
            <>
              <p className="text-lg font-semibold">Nothing saved yet</p>
              <p className="mt-1 text-muted">Tap the bookmark on any deal to keep it here. Only you can see this list.</p>
            </>
          ) : (
            <>
              <p className="text-lg font-semibold">No deals here yet</p>
              <p className="mt-1 text-muted">Found something good? Be the first to share it.</p>
              <Button className="mt-5" onClick={() => setComposing(true)}>Share a deal</Button>
            </>
          )}
        </div>
      ) : (
        <>
          <div>
            {deals.map((d) => (
              <DealCard key={d.id} deal={d} onChange={replace} onReport={setReporting} onBlock={setBlocking} onDelete={setDeleting} replyReloadKey={reloadKey} />
            ))}
          </div>
          <div ref={sentinel} aria-hidden />
          {!last ? (
            <div className="py-6 text-center">
              {/* Scrolling loads more by itself; the button is there for keyboards and if scrolling doesn't. */}
              <Button variant="secondary" loading={more} onClick={loadMore}>Show more</Button>
            </div>
          ) : deals.length > 10 && (
            <p className="py-8 text-center text-sm text-muted">You’re all caught up.</p>
          )}
        </>
      )}

      <div className="mt-8 flex flex-wrap gap-6">
        <button onClick={() => setBlockedOpen(true)} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg cursor-pointer">
          <UserX className="h-4 w-4" aria-hidden /> People you blocked
        </button>
        {reviewer && (
          <Link to="/deals/review" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
            <ShieldCheck className="h-4 w-4" aria-hidden /> Review queue
          </Link>
        )}
      </div>

      {videos && <VideoFeed onClose={() => setVideos(false)} onReport={setReporting} onBlock={setBlocking} reloadKey={reloadKey} />}

      <ComposeSheet open={composing} onClose={() => setComposing(false)} onCreated={(d) => { setDeals((x) => [d, ...x]); setComposing(false); }} />
      <ReportSheet target={reporting} onClose={() => setReporting(null)} />
      <BlockedSheet open={blockedOpen} onClose={() => setBlockedOpen(false)} onChanged={load} />
      <ConfirmDialog open={!!blocking} title={`Block ${blocking?.authorName ?? ''}?`}
        message="You won’t see their deals or replies anymore. They won’t be told. You can unblock them later."
        confirmLabel="Block" loading={busy} onConfirm={confirmBlock} onCancel={() => setBlocking(null)} />
      <ConfirmDialog open={!!deleting} title="Delete this deal?" message="It’s removed for everyone, along with its votes."
        loading={busy} onConfirm={confirmDelete} onCancel={() => setDeleting(null)} />
    </div>
  );
}

type Form = { title: string; body: string; category: string; store: string; url: string; price: string; channel: DealChannel; city: string; expiresOn: string; videoUrl: string };
const EMPTY: Form = { title: '', body: '', category: 'Groceries', store: '', url: '', price: '', channel: 'IN_STORE', city: '', expiresOn: '', videoUrl: '' };

function ComposeSheet({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (d: Deal) => void }) {
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const pick = async (file: File | undefined) => {
    if (!file) return;
    try {
      const small = await shrinkPhoto(file);
      setPhoto(small);
      setPreview(URL.createObjectURL(small));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Couldn’t read that photo.');
    }
  };
  const clearPhoto = () => { setPhoto(null); setPreview(null); };
  const set = (k: keyof Form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const price = form.price.trim() ? Number(form.price.replace(/[$,]/g, '')) : undefined;
    if (price !== undefined && (!Number.isFinite(price) || price < 0)) { setErrors({ price: 'Enter a price, like 3.99' }); return; }
    if (form.channel === 'ONLINE' && !form.url.trim()) { setErrors({ url: 'Online deals need a link' }); return; }
    setSaving(true);
    setErrors({});
    try {
      const deal = await createDeal({
        title: form.title.trim(), category: form.category, store: form.store.trim(), channel: form.channel,
        ...(form.body.trim() ? { body: form.body.trim() } : {}),
        ...(form.url.trim() ? { url: form.url.trim() } : {}),
        ...(price !== undefined ? { price } : {}),
        ...(form.city.trim() ? { city: form.city.trim() } : {}),
        ...(form.expiresOn ? { expiresOn: form.expiresOn } : {}),
        ...(form.videoUrl.trim() ? { videoUrl: form.videoUrl.trim() } : {}),
      });
      let shown = deal;
      if (photo) {
        try {
          shown = await uploadDealImage(deal.id, photo);
        } catch (err) {
          toast.error(getApiMessage(err, 'Your deal was shared, but the photo didn’t upload.'));
        }
      }
      setForm(EMPTY);
      clearPhoto();
      toast.success(shown.status === 'VISIBLE' ? 'Deal shared' : 'Deal sent. It’s being checked before others can see it.');
      onCreated(shown);
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getApiMessage(err, 'Couldn’t share that deal.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Share a deal" description="Everyone on Ledgerly can see it. Your spending stays private.">
      <form onSubmit={submit} className="space-y-4">
        <Input label="What’s the deal?" required maxLength={120} value={form.title} onChange={set('title')} placeholder="Eggs 2 for $5" error={errors.title} />
        <div>
          <label htmlFor="deal-body" className="mb-1.5 block text-sm font-medium">Details <span className="font-normal text-muted">(optional)</span></label>
          <textarea id="deal-body" rows={4} maxLength={2000} value={form.body} onChange={set('body')} placeholder="Where you saw it, any catch, how long it lasts"
            className="w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-fg focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/40 sm:text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Store" required maxLength={100} value={form.store} onChange={set('store')} placeholder="H-E-B" error={errors.store} />
          <Input label="Price (optional)" inputMode="decimal" value={form.price} onChange={set('price')} placeholder="4.99" error={errors.price} />
        </div>
        <div>
          <span className="mb-1.5 block text-sm font-medium">Photo <span className="font-normal text-muted">(optional)</span></span>
          {preview ? (
            <div className="relative">
              <img src={preview} alt="Your photo" className="max-h-56 w-full rounded-lg border border-line object-cover" />
              <button type="button" onClick={clearPhoto} aria-label="Remove photo" className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-black/60 text-white cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
          ) : (
            <label className="flex h-24 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-line text-sm text-muted hover:bg-surface-2 focus-within:outline-2 focus-within:outline-brand">
              <ImagePlus className="h-5 w-5" aria-hidden /> Add a photo
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; pick(f); }} />
            </label>
          )}
        </div>
        <Input label="Video link (optional)" type="url" maxLength={500} value={form.videoUrl} onChange={set('videoUrl')}
          placeholder="YouTube, TikTok or Instagram link" hint="It plays right in the post." error={errors.videoUrl} />
        <Select label="Category" value={form.category} onChange={set('category')} error={errors.category}>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </Select>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Where</legend>
          <div className="flex gap-2">
            {(['IN_STORE', 'ONLINE'] as const).map((c) => (
              <button type="button" key={c} onClick={() => setForm((f) => ({ ...f, channel: c }))} aria-pressed={form.channel === c}
                className={cn('h-10 rounded-full border px-4 text-sm cursor-pointer', form.channel === c ? 'border-brand bg-brand-soft font-semibold text-brand' : 'border-line text-muted hover:text-fg')}>
                {c === 'ONLINE' ? 'Online' : 'In store'}
              </button>
            ))}
          </div>
        </fieldset>
        <Input label={form.channel === 'ONLINE' ? 'Link' : 'Link (optional)'} type="url" maxLength={500} value={form.url} onChange={set('url')} placeholder="https://" error={errors.url} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="City (optional)" maxLength={100} value={form.city} onChange={set('city')} placeholder="Houston" error={errors.city} />
          <Input label="Ends (optional)" type="date" value={form.expiresOn} onChange={set('expiresOn')} error={errors.expiresOn} />
        </div>
        <Button type="submit" loading={saving} className="w-full">Post deal</Button>
      </form>
    </Sheet>
  );
}

function ReportSheet({ target, onClose }: { target: Target | null; onClose: () => void }) {
  const [reason, setReason] = useState<ReportReason>('SPAM');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  useEffect(() => { if (target) { setReason('SPAM'); setNote(''); } }, [target]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!target) return;
    setSending(true);
    try {
      if (target.kind === 'post') await reportDeal(target.id, reason, note.trim() || undefined);
      else await reportReply(target.id, reason, note.trim() || undefined);
      toast.success('Thanks for reporting. We’ll take a look.');
      onClose();
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t send that report.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <Sheet open={!!target} onClose={onClose} title={target?.kind === 'reply' ? 'Report this reply' : 'Report this deal'} description="Reports are private. The poster isn’t told who reported.">
      <form onSubmit={submit} className="space-y-4">
        <fieldset className="space-y-1">
          <legend className="mb-2 text-sm font-medium">What’s wrong with it?</legend>
          {REPORT_REASONS.map((r) => (
            <label key={r.value} className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2.5 hover:bg-surface-2">
              <input type="radio" name="reason" value={r.value} checked={reason === r.value} onChange={() => setReason(r.value)} className="h-4 w-4 accent-[var(--brand)]" />
              <span className="text-[15px]">{r.label}</span>
            </label>
          ))}
        </fieldset>
        <div>
          <label htmlFor="report-note" className="mb-1.5 block text-sm font-medium">Anything else? <span className="font-normal text-muted">(optional)</span></label>
          <textarea id="report-note" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)}
            className="w-full rounded-md border border-line bg-surface px-3 py-2 text-base focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/40 sm:text-sm" />
        </div>
        <Button type="submit" loading={sending} className="w-full">Send report</Button>
      </form>
    </Sheet>
  );
}

function BlockedSheet({ open, onClose, onChanged }: { open: boolean; onClose: () => void; onChanged: () => void }) {
  const [people, setPeople] = useState<BlockedUser[] | null>(null);
  useEffect(() => {
    if (!open) return;
    setPeople(null);
    getBlocked().then(setPeople).catch((err) => { toast.error(getApiMessage(err, 'Couldn’t load that list.')); setPeople([]); });
  }, [open]);

  const remove = async (b: BlockedUser) => {
    try {
      await unblock(b.id);
      setPeople((p) => p?.filter((x) => x.id !== b.id) ?? null);
      onChanged();
    } catch (err) {
      toast.error(getApiMessage(err, 'Couldn’t unblock them.'));
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="People you blocked" description="You don’t see deals from these people.">
      {people === null ? (
        <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted" aria-label="Loading" />
      ) : people.length === 0 ? (
        <p className="text-muted">You haven’t blocked anyone.</p>
      ) : (
        <ul className="divide-y divide-line">
          {people.map((b) => (
            <li key={b.id} className="flex items-center justify-between py-3">
              <span className="font-medium">@{b.username}</span>
              <Button variant="secondary" size="sm" onClick={() => remove(b)}>Unblock</Button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
