import { API } from '@/features/auth/authService';
import type { Expense } from '@/features/expenses/expenseService';

/** An expense the assistant drafted. Nothing is saved until the user taps Confirm. */
export type DraftExpense = Omit<Expense, 'id'>;

export type ChatTurn = { role: 'user' | 'assistant'; content: string };

type BackendResponse = { response?: string; reply?: string; pendingExpense?: DraftExpense | null; pendingExpenses?: DraftExpense[]; citedExpenseIds?: number[] };

/** `cited` are the ids of the expenses behind the answer. */
export type ChatReply = { reply: string; drafts: DraftExpense[]; cited: number[] };

/**
 * Sends a message (plus recent history, so follow-ups like "yes, add it" make sense)
 * to the expense agent. Uses the shared axios client so the session cookie and its
 * renewal behave like every other call.
 */
export async function sendChatMessage(message: string, history: ChatTurn[] = [], signal?: AbortSignal): Promise<ChatReply> {
  const { data } = await API.post<BackendResponse>(
    'chat',
    { message, history, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone },
    { signal, headers: { 'Content-Type': 'application/json' } },
  );
  return { reply: data.reply ?? data.response ?? '', drafts: data.pendingExpenses ?? (data.pendingExpense ? [data.pendingExpense] : []), cited: data.citedExpenseIds ?? [] };
}
