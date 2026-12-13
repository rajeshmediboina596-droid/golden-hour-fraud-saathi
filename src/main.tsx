import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Latin: Inter (body) + Plus Jakarta Sans (headings), self-hosted, see fonts.css.
// Indic: Ek Type's Anek (400, reading text) and Baloo 2 / Tammudu 2 / Tamma 2 (600, headings and emphasis).
// Each file has a unicode-range, so a phone only downloads the script that is on screen.
import './fonts.css';
import '@fontsource/anek-devanagari/devanagari-400.css';
import '@fontsource/anek-telugu/telugu-400.css';
import '@fontsource/anek-kannada/kannada-400.css';
import '@fontsource/baloo-2/devanagari-600.css';
import '@fontsource/baloo-tammudu-2/telugu-600.css';
import '@fontsource/baloo-tamma-2/kannada-600.css';
import '@fontsource/anek-tamil/tamil-400.css';
import '@fontsource/anek-tamil/tamil-600.css';
import '@fontsource/anek-malayalam/malayalam-400.css';
import '@fontsource/anek-malayalam/malayalam-600.css';
import '@fontsource/anek-bangla/bengali-400.css';
import '@fontsource/anek-bangla/bengali-600.css';
import '@fontsource/anek-gujarati/gujarati-400.css';
import '@fontsource/anek-gujarati/gujarati-600.css';
import '@fontsource/anek-gurmukhi/gurmukhi-400.css';
import '@fontsource/anek-gurmukhi/gurmukhi-600.css';
import '@fontsource/anek-odia/oriya-400.css';
import '@fontsource/anek-odia/oriya-600.css';
import './index.css';
import App from './App';
import { loadLocale } from './locales';
import { loadLang } from './lib/storage';
import { isLang } from './lib/types';


// Offline support: the parser runs on the device, so once loaded the whole flow works without a network.
if (import.meta.env.PROD && 'serviceWorker' in navigator && !new URLSearchParams(location.search).has('nosw')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}

// a saved Tamil / Malayalam / ... choice loads its text chunk before the first render (no flash of English)
const asked = new URLSearchParams(location.search).get('sample');
void loadLocale(isLang(asked) ? asked : loadLang('hi')).finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
