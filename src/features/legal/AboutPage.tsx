import PublicLayout, { PageHeading } from './PublicLayout';
import { Blank } from './Blank';
import { SITE } from '@/shared/site';

const FEATURES = [
  ['Track every dollar', 'Log spending, refunds and money received, or bring them in from your bank or a statement file.'],
  ['Budgets that warn you early', 'Set a monthly budget per category and see when you’re getting close.'],
  ['Scan receipts', 'Take a photo and Ledgerly fills in the store, amount and date for you to check.'],
  ['Ask about your money', 'The assistant answers questions about your spending and drafts entries you confirm before they’re saved.'],
];

export default function AboutPage() {
  return (
    <PublicLayout>
      <PageHeading title="About Ledgerly" subtitle="A simple, honest way to see where your money goes." />

      <ul className="grid gap-4 sm:grid-cols-2">
        {FEATURES.map(([title, body]) => (
          <li key={title} className="rounded-lg border border-line bg-surface-2/50 p-5">
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted">{body}</p>
          </li>
        ))}
      </ul>

      <section id="contact" className="mt-12 scroll-mt-8">
        <h2 className="text-xl font-bold tracking-tight">Contact</h2>
        <p className="mt-3 leading-relaxed">
          Ledgerly is made by <Blank value={SITE.ownerName} label="OWNER OR COMPANY NAME" />. For help, feedback or privacy requests, email{' '}
          {SITE.contactEmail
            ? <a href={`mailto:${SITE.contactEmail}`} className="font-medium text-brand hover:underline">{SITE.contactEmail}</a>
            : <Blank value={null} label="CONTACT EMAIL" />}.
        </p>
      </section>
    </PublicLayout>
  );
}
