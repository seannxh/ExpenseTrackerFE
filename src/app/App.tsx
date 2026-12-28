import { Navigate, Route, Routes } from 'react-router-dom';
import RequireAuth from './RequireAuth';
import AppShell from './AppShell';
import LoginPage from '@/features/auth/LoginPage';
import SignupPage from '@/features/auth/SignupPage';
import OAuthSuccess from '@/features/auth/OAuthSuccessPage';
import ForgotPasswordPage from '@/features/auth/ForgotPasswordPage';
import ResetPasswordPage from '@/features/auth/ResetPasswordPage';
import OverviewPage from '@/features/overview/OverviewPage';
import TransactionsPage from '@/features/expenses/TransactionsPage';
import SettingsPage from '@/features/settings/SettingsPage';
import PriceWatchPage from '@/features/pricewatch/PriceWatchPage';
import PrivacyPage from '@/features/legal/PrivacyPage';
import TermsPage from '@/features/legal/TermsPage';
import AboutPage from '@/features/legal/AboutPage';
import NotFoundPage from '@/features/legal/NotFoundPage';

export default function App() {
  const signedIn = !!localStorage.getItem('token');

  return (
    <Routes>
      <Route path="/" element={<Navigate to={signedIn ? '/dashboard' : '/login'} replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/oauth2/success" element={<OAuthSuccess />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/about" element={<AboutPage />} />

      <Route element={<RequireAuth><AppShell /></RequireAuth>}>
        <Route path="/dashboard" element={<OverviewPage />} />
        <Route path="/transactions" element={<TransactionsPage />} />
        <Route path="/price-watch" element={<PriceWatchPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
