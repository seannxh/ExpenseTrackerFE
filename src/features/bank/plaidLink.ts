import { during } from '@/shared/waiting';

type Institution = { institution_id: string; name: string } | null;
type Handler = { open: () => void; destroy: () => void };
type Plaid = {
  create: (config: {
    token: string;
    onSuccess: (publicToken: string, metadata: { institution: Institution }) => void;
    onExit: (error: { display_message?: string | null } | null) => void;
  }) => Handler;
};
declare global { interface Window { Plaid?: Plaid } }

export type LinkResult = { publicToken: string; institutionId: string; institutionName: string };

let loading: Promise<Plaid> | null = null;

/** Plaid requires its script to come from its own CDN. It is only fetched when someone connects a bank. */
function loadPlaid(): Promise<Plaid> {
  loading ??= new Promise<Plaid>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.plaid.com/link/v2/stable/link-initialize.js';
    script.onload = () => (window.Plaid ? resolve(window.Plaid) : reject(new Error()));
    script.onerror = () => reject(new Error());
    document.head.append(script);
  }).catch(() => {
    loading = null; // allow another try
    throw new Error('Couldn’t open the bank sign-in. If you use an ad blocker, allow plaid.com and try again.');
  });
  return loading;
}

/** Opens Plaid's own sign-in window. We never see the bank password. Resolves to null if the user closes it. */
export async function openPlaid(token: string): Promise<LinkResult | null> {
  const plaid = await during('Connecting your bank', loadPlaid);
  return new Promise((resolve, reject) => {
    const handler = plaid.create({
      token,
      onSuccess: (publicToken, { institution }) => {
        handler.destroy();
        resolve({ publicToken, institutionId: institution?.institution_id ?? 'unknown', institutionName: institution?.name ?? 'Your bank' });
      },
      onExit: (error) => {
        handler.destroy();
        if (error) reject(new Error(error.display_message || 'Your bank couldn’t be connected. Please try again.'));
        else resolve(null);
      },
    });
    handler.open();
  });
}
