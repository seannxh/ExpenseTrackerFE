import { API } from '@/features/auth/authService';

/* Usernames, friends and messages. Other people only ever come back as a username (no @), never a name or email. */

export type Relationship = 'SELF' | 'NONE' | 'REQUEST_SENT' | 'REQUEST_RECEIVED' | 'FRIENDS' | 'BLOCKED';
export type Person = { username: string; relationship: Relationship; requestId: number | null; since: string | null };
export type MyProfile = { username: string; canChangeUsernameAt: string | null; usernameChangeDays: number; followers: number; following: number };
/** Someone's profile page. `posts` counts their live deals. */
export type PublicProfile = Person & { followers: number; following: number; iFollow: boolean; followsMe: boolean; posts: number };
export type FollowList = { people: { username: string; iFollow: boolean }[]; page: number; last: boolean };
export type UsernameCheck = { username: string; available: boolean; message: string | null };
export type FriendRequests = { incoming: Person[]; outgoing: Person[] };

export type SharedPost = {
  id: number; available: boolean; title: string | null; store: string | null; price: number | null;
  category: string | null; url: string | null; videoUrl: string | null; hasImage: boolean; authorUsername: string | null;
};
export type Message = { id: number; mine: boolean; body: string | null; sharedPost: SharedPost | null; createdAt: string };
export type Chat = { username: string; canMessage: boolean; messages: Message[]; hasOlder: boolean };
export type ConversationRow = { username: string; preview: string; lastFromMe: boolean; lastMessageAt: string; unread: number; canMessage: boolean };
export type Unread = { messages: number; friendRequests: number };
export type ReportReason = 'SPAM' | 'SCAM_OR_FAKE' | 'HARASSMENT_OR_HATE' | 'PERSONAL_INFO' | 'ILLEGAL' | 'OFF_TOPIC' | 'OTHER';

const at = (username: string) => encodeURIComponent(username.replace(/^@/, ''));

export const getMyProfile = async () => (await API.get<MyProfile>('profile')).data;
export const changeUsername = async (username: string) => (await API.put<MyProfile>('profile/username', { username })).data;
export const checkUsername = async (username: string, signal?: AbortSignal) =>
  (await API.get<UsernameCheck>('profile/username-check', { params: { username }, signal })).data;

export const searchPeople = async (q: string, signal?: AbortSignal) => (await API.get<Person[]>('people', { params: { q }, signal })).data;
export const getPerson = async (username: string) => (await API.get<PublicProfile>(`people/${at(username)}`)).data;
export const followPerson = async (username: string) => (await API.post<PublicProfile>(`people/${at(username)}/follow`)).data;
export const unfollowPerson = async (username: string) => (await API.delete<PublicProfile>(`people/${at(username)}/follow`)).data;
export const removeFollower = async (username: string) => { await API.delete(`people/${at(username)}/follower`); };
export const getFollowers = async (username: string, page = 0) => (await API.get<FollowList>(`people/${at(username)}/followers`, { params: { page } })).data;
export const getFollowing = async (username: string, page = 0) => (await API.get<FollowList>(`people/${at(username)}/following`, { params: { page } })).data;
export const blockPerson = async (username: string) => { await API.post(`people/${at(username)}/block`); };
export const unblockPerson = async (username: string) => { await API.delete(`people/${at(username)}/block`); };

export const getFriends = async () => (await API.get<Person[]>('friends')).data;
export const removeFriend = async (username: string) => { await API.delete(`friends/${at(username)}`); };
export const getFriendRequests = async () => (await API.get<FriendRequests>('friends/requests')).data;
export const sendFriendRequest = async (username: string) => (await API.post<Person>('friends/requests', { username })).data;
export const acceptFriendRequest = async (id: number) => (await API.post<Person>(`friends/requests/${id}/accept`)).data;
export const declineFriendRequest = async (id: number) => { await API.post(`friends/requests/${id}/decline`); };
export const cancelFriendRequest = async (id: number) => { await API.delete(`friends/requests/${id}`); };

export const getConversations = async () => (await API.get<ConversationRow[]>('messages')).data;
export const getUnread = async () => (await API.get<Unread>('messages/unread')).data;
/** `after`: only messages newer than this id (polling). `before`: the page before this id (scrolling up). */
export const getChat = async (username: string, opts: { after?: number; before?: number } = {}, signal?: AbortSignal) =>
  (await API.get<Chat>(`messages/with/${at(username)}`, { params: opts, signal })).data;
export const sendMessage = async (to: string, body: string | null, sharedPostId?: number) =>
  (await API.post<Message>('messages', { to: to.replace(/^@/, ''), body, sharedPostId })).data;
export const markChatRead = async (username: string, upTo: number) => { await API.post(`messages/with/${at(username)}/read`, { upTo }); };
export const reportMessage = async (id: number, reason: ReportReason, note?: string) => { await API.post(`messages/${id}/report`, { reason, note }); };

export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: 'SPAM', label: 'Spam' },
  { value: 'SCAM_OR_FAKE', label: 'Scam or fake deal' },
  { value: 'HARASSMENT_OR_HATE', label: 'Harassment or hate' },
  { value: 'PERSONAL_INFO', label: 'Shares someone’s private info' },
  { value: 'ILLEGAL', label: 'Something illegal' },
  { value: 'OTHER', label: 'Something else' },
];

/** How often an open chat asks for new messages, and how often the nav badge refreshes. Polling, no paid realtime service. */
export const CHAT_POLL_MS = 4000;
export const BADGE_POLL_MS = 30000;
