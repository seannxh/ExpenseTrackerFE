import { useState } from 'react';
import { Landmark } from 'lucide-react';
import { Button, Card, ConfirmDialog } from '@/shared/ui';
import { useExpenses } from '@/features/expenses/expenses-context';
import type { BankConnection } from './bankService';

const when = (iso: string | null) =>
  iso ? `Checked ${new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : 'Waiting for your bank to share purchases';

/** Hidden until the server has bank import set up. */
export default function BankSection() {
  const { bank } = useExpenses();
  const [leaving, setLeaving] = useState<BankConnection | null>(null);
  if (!bank.enabled) return null;
  return (
    <Card className="p-6">
      <h2 className="text-base font-semibold">Bank accounts</h2>
      <p className="mb-5 mt-0.5 text-pretty text-sm text-muted">
        Connect a bank or card, and purchases, refunds and pay are added for you once they clear. You sign in with Plaid, so Ledgerly never sees your bank password. Transfers and card payments are left out.
      </p>
      {bank.connections.length > 0 && (
        <ul className="mb-5 divide-y divide-line border-y border-line">
          {bank.connections.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <Landmark className="h-5 w-5 shrink-0 text-brand" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{c.name}</p>
                <p className={c.needsLogin ? 'text-sm text-danger' : 'text-sm text-muted'}>{c.needsLogin ? 'Your bank needs you to sign in again' : when(c.lastSyncedAt)}</p>
              </div>
              {c.needsLogin && <Button size="sm" disabled={bank.busy} onClick={() => bank.connect(c)}>Sign in</Button>}
              <Button size="sm" variant="ghost" disabled={bank.busy} onClick={() => setLeaving(c)}>Disconnect</Button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-3">
        <Button loading={bank.busy} onClick={() => bank.connect()}>{bank.connections.length ? 'Connect another' : 'Connect a bank'}</Button>
        {bank.connections.length > 0 && <Button variant="secondary" disabled={bank.busy} onClick={bank.checkNow}>Check now</Button>}
      </div>
      <ConfirmDialog
        open={!!leaving} title={`Disconnect ${leaving?.name ?? ''}?`} confirmLabel="Disconnect" loading={bank.busy}
        message="Ledgerly will lose access and stop adding purchases. Expenses it already added will stay."
        onConfirm={async () => { if (leaving) await bank.disconnect(leaving); setLeaving(null); }} onCancel={() => setLeaving(null)}
      />
    </Card>
  );
}
