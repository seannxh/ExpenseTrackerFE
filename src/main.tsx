import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { Toaster } from 'sonner';

import './index.css';
import App from '@/app/App';
import { ThemeProvider, useTheme } from '@/app/theme';
import { API, initAuthFromStorage, setAuthToken, setRefreshToken } from '@/features/auth/authService';
import { isDemo } from '@/demo/flag';

// Make sure the Authorization header is set before first render
initAuthFromStorage();

if (isDemo) {
  const { demoAdapter, demoToken } = await import('@/demo/adapter');
  API.defaults.adapter = demoAdapter;
  setAuthToken(demoToken());
  setRefreshToken('demo');
}

// The demo is hosted inside a frame that owns the address bar.
const Router = isDemo ? MemoryRouter : BrowserRouter;

function Root() {
  const { theme } = useTheme();
  return (
    <>
      <App />
      <Toaster theme={theme} position="bottom-left" mobileOffset={{ bottom: 88 }} style={{ fontFamily: 'inherit' }} closeButton />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <Router>
        <Root />
      </Router>
    </ThemeProvider>
  </StrictMode>,
);
