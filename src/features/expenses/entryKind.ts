// Kept apart from expenseService so math helpers can use it without loading the API client.

/** EXPENSE is money spent. REFUND is money back from a purchase, and it takes its amount off that category. */
export type EntryKind = 'EXPENSE' | 'REFUND';

type Row = { amount: number; kind?: EntryKind };

export const isRefund = (e: { kind?: EntryKind }) => e.kind === 'REFUND';

/** The row's effect on spending: expenses add, refunds take away. */
export const signedAmount = (e: Row) => (isRefund(e) ? -e.amount : e.amount);
