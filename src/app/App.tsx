import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { PageLoader } from '@/shared/PageLoader';
import { OpeningDone } from './OpeningDone';
import RequireAuth from './RequireAuth';
import { isSignedIn } from '@/features/auth/session';
import LandingPage from '@/features/landing/LandingPage';
import { isDemo } from '@/demo/flag';
import LoginPage from '@/features/auth/LoginPage';
import OAuthSuccess from '@/features/auth/OAuthSuccessPage';
import SignupPage from '@/features/auth/SignupPage';

// Each page loads its own code the first time it is opened, so the first screen loads faster.
const AppShell = lazy(() => import('./AppShell')); // the front page and sign-in don't need any of it
const ForgotPasswordPage = lazy(() => import('@/features/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/features/auth/ResetPasswordPage'));
const OverviewPage = lazy(() => import('@/features/overview/OverviewPage'));
const TransactionsPage = lazy(() => import('@/features/expenses/TransactionsPage'));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'));
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage'));
const AssetPage = lazy(() => import('@/features/profile/AssetPage'));
const FriendsPage = lazy(() => import('@/features/social/FriendsPage'));
const MessagesPage = lazy(() => import('@/features/social/MessagesPage'));
const DealsPage = lazy(() => import('@/features/deals/DealsPage'));
const ReviewPage = lazy(() => import('@/features/deals/ReviewPage'));
const PrivacyPage = lazy(() => import('@/features/legal/PrivacyPage'));
const TermsPage = lazy(() => import('@/features/legal/TermsPage'));
const AboutPage = lazy(() => import('@/features/legal/AboutPage'));
const NotFoundPage = lazy(() => import('@/features/legal/NotFoundPage'));

/** Checks who is signed in each time it shows, so signing out lands on the front page and signing in never does. */
const Front = () => (isSignedIn() ? <Navigate to="/dashboard" replace /> : <LandingPage />);

export default function App() {
  return (
    <Suspense fallback={<PageLoader fullScreen />}>
    <OpeningDone />
    <Routes>
      <Route path="/" element={<Front />} />
      <Route path="/login" element={isDemo ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
      <Route path="/signup" element={isDemo ? <Navigate to="/dashboard" replace /> : <SignupPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/oauth2/success" element={<OAuthSuccess />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/about" element={<AboutPage />} />

      <Route element={<RequireAuth><AppShell /></RequireAuth>}>
        <Route path="/dashboard" element={<OverviewPage />} />
        <Route path="/transactions" element={<TransactionsPage />} />
        <Route path="/deals" element={<DealsPage />} />
        <Route path="/deals/review" element={<ReviewPage />} />
        <Route path="/friends" element={<FriendsPage />} />
        <Route path="/messages" element={<MessagesPage />} />
        <Route path="/messages/:username" element={<MessagesPage />} />
        {/* Price watch is gone, but its old links and emails may still be around. */}
        <Route path="/price-watch" element={<Navigate to="/dashboard" replace />} />
        <Route path="/net-worth" element={<Navigate to="/profile" replace />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/profile/assets/:id" element={<AssetPage />} />
        <Route path="/people/:username" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </Suspense>
  );
}
