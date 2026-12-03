import { API } from './authService';

// Accept either shape from the backend and normalize
type BackendResponse = { response?: string; reply?: string };

/** Uses the shared axios client so the JWT and token refresh behave like every other call. */
export async function sendChatMessage(message: string, signal?: AbortSignal): Promise<{ reply: string }> {
  const { data } = await API.post<BackendResponse>(
    'chat',
    { message },
    { signal, headers: { 'Content-Type': 'application/json' } },
  );
  return { reply: data.reply ?? data.response ?? '' };
}
