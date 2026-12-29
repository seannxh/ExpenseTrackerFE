import { Link } from 'react-router-dom';
import { isSignedIn } from '@/features/auth/session';
import PublicLayout, { PageHeading } from './PublicLayout';
import { SignpostArt } from '@/shared/Illustrations';

export default function NotFoundPage() {
  const signedIn = isSignedIn();
  return (
    <PublicLayout>
      <SignpostArt className="mb-6 h-32 w-auto" />
      <PageHeading title="Page not found" subtitle="That link doesn’t go anywhere in Ledgerly." />
      <Link to={signedIn ? '/dashboard' : '/login'}
        className="inline-flex h-11 items-center rounded-md bg-brand px-5 text-[15px] font-semibold text-brand-fg hover:bg-brand-hover">
        {signedIn ? 'Go to your overview' : 'Go to sign in'}
      </Link>
    </PublicLayout>
  );
}
