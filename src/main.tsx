import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Two Ek Type superfamilies that cover Latin, Devanagari, Telugu and Kannada with one design:
//  - Anek (400) for reading text
//  - Baloo 2 / Baloo Tammudu 2 / Baloo Tamma 2 (600) for headings, buttons and key numbers: rounded and friendly
// Each file has a unicode-range, so a phone only downloads the script that is on screen.
import '@fontsource/anek-latin/latin-400.css';
import '@fontsource/anek-devanagari/devanagari-400.css';
import '@fontsource/anek-telugu/telugu-400.css';
import '@fontsource/anek-kannada/kannada-400.css';
import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/devanagari-600.css';
import '@fontsource/baloo-tammudu-2/telugu-600.css';
import '@fontsource/baloo-tamma-2/kannada-600.css';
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
