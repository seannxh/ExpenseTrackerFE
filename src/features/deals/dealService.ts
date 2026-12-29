import { API } from '@/features/auth/authService';

export type DealChannel = 'ONLINE' | 'IN_STORE';
export type DealStatus = 'VISIBLE' | 'UNDER_REVIEW' | 'REMOVED';
export type DealSort = 'new' | 'top';

export type Deal = {
  id: number;
  title: string;
  body: string | null;
  category: string;
  store: string;
  url: string | null;
  price: number | null;
  channel: DealChannel;
  city: string | null;
  expiresOn: string | null;
  videoUrl: string | null;
  hasImage: boolean;
  status: DealStatus;
  score: number;
  commentCount: number;
  /** The poster's @username, without the @. Posts never carry a real name or email. */
  authorUsername: string;
  saved: boolean;
  mine: boolean;
  myVote: -1 | 0 | 1;
  createdAt: string;
  updatedAt: string | null;
};

export type NewDeal = {
  title: string;
  body?: string;
  category: string;
  store: string;
  url?: string;
  price?: number;
  channel: DealChannel;
  city?: string;
  expiresOn?: string;
  videoUrl?: string;
};

/** One page of a feed. Pass `nextCursor` back to get the page after it; null means this was the last page. */
export type DealPage = { content: Deal[]; nextCursor: string | null; page: number; totalPages: number; last: boolean };

export type ReportReason = 'SPAM' | 'SCAM_OR_FAKE' | 'HARASSMENT_OR_HATE' | 'PERSONAL_INFO' | 'ILLEGAL' | 'OFF_TOPIC' | 'OTHER';

export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: 'SPAM', label: 'Spam or self-promotion' },
  { value: 'SCAM_OR_FAKE', label: 'Scam or fake deal' },
  { value: 'HARASSMENT_OR_HATE', label: 'Harassment or hate' },
  { value: 'PERSONAL_INFO', label: 'Shares someone’s personal info' },
  { value: 'ILLEGAL', label: 'Illegal goods' },
  { value: 'OFF_TOPIC', label: 'Not a deal' },
  { value: 'OTHER', label: 'Something else' },
];

export type BlockedUser = { id: number; username: string; blockedAt: string };

/**
 * A page of the feed, by cursor: '' for the first page, then each page's `nextCursor`. Cursor paging picks up right
 * after the last deal shown, so new posts arriving while someone scrolls don't repeat a deal or skip one.
 */
export const getDeals = async (sort: DealSort, category: string, cursor = '', video = false) =>
  (await API.get<DealPage>('deals', { params: { sort, cursor, size: video ? 8 : 15, ...(category ? { category } : {}), ...(video ? { video: true } : {}) } })).data;

/** Live deals from people you follow, newest first, by cursor like the main feed. */
export const getFollowingDeals = async (cursor = '') => (await API.get<DealPage>('deals/following', { params: { cursor, size: 15 } })).data;

export const getSaved = async (cursor = '') => (await API.get<DealPage>('deals/saved', { params: { cursor, size: 15 } })).data;

export const saveDeal = async (id: number, saved: boolean) => (await API.put<Deal>(`deals/${id}/save`, { saved })).data;

/** Uploads the deal's one photo (already shrunk by the caller). */
export const uploadDealImage = async (id: number, photo: Blob) => {
  const form = new FormData();
  form.append('image', photo, 'deal.jpg');
  return (await API.post<Deal>(`deals/${id}/image`, form, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
};

/** Photos need the same sign-in as the feed, so they're fetched with the token and shown from a blob URL. */
export const fetchDealImage = async (id: number) => (await API.get<Blob>(`deals/${id}/image`, { responseType: 'blob' })).data;

export type Reply = { id: number; postId: number; parentId: number | null; body: string; status: DealStatus; authorUsername: string; mine: boolean; createdAt: string };

export const getReplies = async (postId: number) => (await API.get<Reply[]>(`deals/${postId}/comments`)).data;

export const addReply = async (postId: number, body: string, parentId?: number) =>
  (await API.post<Reply>(`deals/${postId}/comments`, { body, ...(parentId ? { parentId } : {}) })).data;

export const deleteReply = async (id: number) => { await API.delete(`deals/comments/${id}`); };

export const reportReply = async (id: number, reason: ReportReason, note?: string) => {
  await API.post(`deals/comments/${id}/report`, { reason, ...(note ? { note } : {}) });
};

export const blockReplyAuthor = async (id: number) => { await API.post(`deals/comments/${id}/block-author`); };

export type QueueItem = { type: 'POST' | 'COMMENT'; id: number; postId: number; title: string | null; body: string | null; authorName: string; status: DealStatus; reports: number; reason: string; createdAt: string };

export const getReviewAccess = async () => (await API.get<{ reviewer: boolean }>('deals/review/access')).data.reviewer;

export const getReviewQueue = async () => (await API.get<QueueItem[]>('deals/review/queue')).data;

export const decide = async (item: QueueItem, action: 'RESTORE' | 'REMOVE') => {
  await API.post(`deals/review/${item.type === 'POST' ? 'posts' : 'comments'}/${item.id}`, { action });
};

export const createDeal = async (deal: NewDeal) => (await API.post<Deal>('deals', deal)).data;

export const deleteDeal = async (id: number) => { await API.delete(`deals/${id}`); };

export const voteDeal = async (id: number, value: -1 | 0 | 1) => (await API.put<Deal>(`deals/${id}/vote`, { value })).data;

export const reportDeal = async (id: number, reason: ReportReason, note?: string) => {
  await API.post(`deals/${id}/report`, { reason, ...(note ? { note } : {}) });
};

export const blockAuthor = async (id: number) => { await API.post(`deals/${id}/block-author`); };

export const getBlocked = async () => (await API.get<BlockedUser[]>('deals/blocked')).data;

export const unblock = async (blockId: number) => { await API.delete(`deals/blocked/${blockId}`); };

/** What a report or block is about: a deal or a reply. */
export type Target = { kind: 'post' | 'reply'; id: number; authorName: string };
