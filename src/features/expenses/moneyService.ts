import { API } from '@/features/auth/authService';
import type { Expense } from './expenseService';

export type Budget = { category: string; amount: number };
export type NewExpense = Omit<Expense, 'id'>;

const MAX_SIDE = 1600;

/** Phone photos are many megabytes; a receipt stays readable at a fraction of that. */
async function shrink(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('Your browser can’t open that image. Try a JPEG or PNG, or a screenshot of it.');
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff'; // transparent screenshots would turn black as JPEG
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Couldn’t read that image.'))), 'image/jpeg', 0.85));
}

/** Reads a receipt. Saves nothing; `needsReview` means the date was not legible. */
export async function scanReceipt(file: File, quiet = false): Promise<{ expense: NewExpense; needsReview: boolean }> {
  const form = new FormData();
  form.append('image', await shrink(file), 'receipt.jpg');
  form.append('timezone', Intl.DateTimeFormat().resolvedOptions().timeZone);
  const res = await API.post('receipts/scan', form, { headers: { 'Content-Type': 'multipart/form-data' }, quiet });
  return res.data;
}

export const importExpenses = async (expenses: NewExpense[]) =>
  (await API.post<{ added: Expense[]; skipped: number }>('expenses/import', { expenses })).data;

export const getBudgets = async () => (await API.get<Budget[]>('budgets')).data;

/** An amount of 0 removes the budget. Returns the full list. */
export const saveBudget = async (budget: Budget) => (await API.put<Budget[]>('budgets', budget)).data;
