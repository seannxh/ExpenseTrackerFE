import { Link } from 'react-router-dom';
import PublicLayout, { DraftNotice, PageHeading } from './PublicLayout';

/* Placeholder until real terms are written and reviewed. */
export default function TermsPage() {
  return (
    <PublicLayout>
      <DraftNotice />
      <PageHeading title="Terms of Service" subtitle="These terms are still being written." />
      <div className="space-y-3 leading-relaxed">
        <p>Ledgerly’s full terms of service will be posted here before launch.</p>
        <p>Until then, our <Link to="/privacy" className="font-medium text-brand hover:underline">Privacy Policy</Link> explains what we collect and how we use it.</p>
      </div>
    </PublicLayout>
  );
}
