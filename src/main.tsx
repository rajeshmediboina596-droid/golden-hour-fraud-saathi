import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Anek: one superfamily by Ek Type, drawn to match across Latin, Devanagari, Telugu and Kannada.
// Two weights per script; each script's file is fetched only when that script is on screen (unicode-range).
import '@fontsource/anek-latin/latin-400.css';
import '@fontsource/anek-latin/latin-600.css';
import '@fontsource/anek-devanagari/devanagari-400.css';
import '@fontsource/anek-devanagari/devanagari-600.css';
import '@fontsource/anek-telugu/telugu-400.css';
import '@fontsource/anek-telugu/telugu-600.css';
import '@fontsource/anek-kannada/kannada-400.css';
import '@fontsource/anek-kannada/kannada-600.css';
import './index.css';
import App from './App';

// Offline support: the parser runs on the device, so once loaded the whole flow works without a network.
if (import.meta.env.PROD && 'serviceWorker' in navigator && !new URLSearchParams(location.search).has('nosw')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
