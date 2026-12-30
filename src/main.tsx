import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter, MemoryRouter } from 'react-router-dom';
import { Toaster } from 'sonner';

import './index.css';
import App from '@/app/App';
import { ThemeProvider, useTheme } from '@/app/theme';
import { WaitScreen } from '@/shared/WaitScreen';
import { API } from '@/features/auth/authService';
import { isSignedIn, markSignedIn } from '@/features/auth/session';
import { preloadApp } from '@/app/preload';
import { isDemo, isDemoTab } from '@/demo/flag';

if (isDemo) {
  const { demoAdapter, demoEmail } = await import('@/demo/adapter');
  API.defaults.adapter = demoAdapter;
  markSignedIn(demoEmail());
}

if (isSignedIn()) preloadApp();

/**
 * In a tab of its own the demo keeps its page after the #, so Back, reload and copied links work. In a frame it keeps
 * the page in memory, because Back belongs to the page around it. `#/profile` opens on that page either way.
 */
function Router({ children }: { children: ReactNode }) {
  if (isDemoTab) return <HashRouter>{children}</HashRouter>;
  if (isDemo) return <MemoryRouter initialEntries={[location.hash.slice(1) || '/']}>{children}</MemoryRouter>;
  return <BrowserRouter>{children}</BrowserRouter>;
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
