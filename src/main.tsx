import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { Analytics } from '@vercel/analytics/react';

import './index.css';
import App from '@/app/App';
import { ThemeProvider, useTheme } from '@/app/theme';
import { API } from '@/features/auth/authService';
import { markSignedIn } from '@/features/auth/session';
import { isDemo } from '@/demo/flag';

if (isDemo) {
  const { demoAdapter, demoEmail } = await import('@/demo/adapter');
  API.defaults.adapter = demoAdapter;
  markSignedIn(demoEmail());
}

// The demo is hosted inside a frame that owns the address bar.
const Router = isDemo ? MemoryRouter : BrowserRouter;

function Root() {
  const { theme } = useTheme();
  return (
    <>
      <App />
      <Toaster theme={theme} position="bottom-left" mobileOffset={{ bottom: 88 }} style={{ fontFamily: 'inherit' }} closeButton />
      <Analytics />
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
