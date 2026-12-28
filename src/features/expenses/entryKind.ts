// Kept apart from expenseService so math helpers can use it without loading the API client.

/**
 * EXPENSE is money spent. REFUND is money back from a purchase, and it takes its amount off that category.
 * INCOME is money received; it is never part of spending.
 */
export type EntryKind = 'EXPENSE' | 'REFUND' | 'INCOME';

type Row = { amount: number; kind?: EntryKind };

export const isRefund = (e: { kind?: EntryKind }) => e.kind === 'REFUND';
export const isIncome = (e: { kind?: EntryKind }) => e.kind === 'INCOME';
/** Rows saved before refunds existed have no kind, and they were all expenses. */
export const isExpense = (e: { kind?: EntryKind }) => !e.kind || e.kind === 'EXPENSE';
export const isMoneyIn = (e: { kind?: EntryKind }) => !isExpense(e);

/** The row's effect on spending: expenses add, refunds take away, income doesn't count. */
export const signedAmount = (e: Row) => (isIncome(e) ? 0 : isRefund(e) ? -e.amount : e.amount);
