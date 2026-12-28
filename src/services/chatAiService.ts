import { API } from './authService';
import type { Expense } from './expenseService';

/** An expense the assistant drafted. Nothing is saved until the user taps Confirm. */
export type DraftExpense = Omit<Expense, 'id'>;

export type ChatTurn = { role: 'user' | 'assistant'; content: string };

type BackendResponse = { response?: string; reply?: string; pendingExpense?: DraftExpense | null };

export type ChatReply = { reply: string; pendingExpense: DraftExpense | null };

/**
 * Sends a message (plus recent history, so follow-ups like "yes, add it" make sense)
 * to the expense agent. Uses the shared axios client so the JWT and token refresh
 * behave like every other call.
 */
export async function sendChatMessage(message: string, history: ChatTurn[] = [], signal?: AbortSignal): Promise<ChatReply> {
  const { data } = await API.post<BackendResponse>(
    'chat',
    { message, history },
    { signal, headers: { 'Content-Type': 'application/json' } },
  );
  return { reply: data.reply ?? data.response ?? '', pendingExpense: data.pendingExpense ?? null };
}
