import { Navigate, Route, Routes } from 'react-router-dom';
import RequireAuth from './components/requiredauth';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import OAuthSuccess from './pages/OAuthSuccess';
import Dashboard from './pages/dashboard';

export default function App() {
  const signedIn = !!localStorage.getItem('token');

  return (
    <Routes>
      <Route path="/" element={<Navigate to={signedIn ? '/dashboard' : '/login'} replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/oauth2/success" element={<OAuthSuccess />} />
      <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
