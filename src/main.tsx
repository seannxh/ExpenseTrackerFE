import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { Toaster } from 'sonner';

import './index.css';
import App from '@/app/App';
import { ThemeProvider, useTheme } from '@/app/theme';
import { WaitScreen } from '@/shared/WaitScreen';
import { API } from '@/features/auth/authService';
import { isSignedIn, markSignedIn } from '@/features/auth/session';
import { preloadApp } from '@/app/preload';
import { isDemo } from '@/demo/flag';

if (isDemo) {
  const { demoAdapter, demoEmail } = await import('@/demo/adapter');
  API.defaults.adapter = demoAdapter;
  markSignedIn(demoEmail());
}

if (isSignedIn()) preloadApp();

/** The demo runs inside a frame that owns the address bar, so it keeps its page in memory. `#/net-worth` opens on that page. */
function Router({ children }: { children: ReactNode }) {
  return isDemo
    ? <MemoryRouter initialEntries={[location.hash.slice(1) || '/']}>{children}</MemoryRouter>
    : <BrowserRouter>{children}</BrowserRouter>;
}

function Root() {
  const { theme } = useTheme();
  return (
    <>
      <App />
      <Toaster theme={theme} position="bottom-left" mobileOffset={{ bottom: 88 }} style={{ fontFamily: 'inherit' }} closeButton />
      <WaitScreen />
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
