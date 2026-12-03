import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';

import './index.css';
import App from './App.tsx';
import { ThemeProvider, useTheme } from './lib/theme';
import { initAuthFromStorage } from './services/authService';

// Make sure the Authorization header is set before first render
initAuthFromStorage();

function Root() {
  const { theme } = useTheme();
  return (
    <>
      <App />
      <Toaster theme={theme} position="bottom-right" richColors closeButton />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <BrowserRouter>
        <Root />
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>,
);
