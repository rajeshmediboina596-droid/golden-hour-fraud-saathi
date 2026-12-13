import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Inline the (small) CSS bundle into index.html: one less render-blocking round trip on slow mobile networks. */
function inlineCss(): Plugin {
  return {
    name: 'saathi-inline-css',
    apply: 'build',
    enforce: 'post',
    generateBundle(_opts, bundle) {
      const html = bundle['index.html'];
      if (!html || html.type !== 'asset') return;
      let source = String(html.source);
      for (const [name, chunk] of Object.entries(bundle)) {
        if (chunk.type !== 'asset' || !name.endsWith('.css')) continue;
        // asset names are like assets/index-AbC123.css: only the dots need escaping
        const tag = new RegExp(`<link rel="stylesheet"[^>]*href="/${name.split('.').join('\\.')}"[^>]*>`);
        if (!tag.test(source)) continue;
        source = source.replace(tag, () => `<style>${String(chunk.source)}</style>`);
        // keep the file: a lazy chunk's dynamic import (the call screen loading the assistant) still lists it as a
        // dependency to preload, and a missing file made that import fail. Same rules, so loading it changes nothing.
      }
      // preload the Latin fonts the first screen uses (Inter body, Plus Jakarta Sans 700 / 800 headings): they arrive
      // with the HTML instead of swapping in later and re-laying-out the page
      const fonts = Object.keys(bundle).filter((n) => /\/(?:inter-latin-400-normal|plus-jakarta-sans-latin-(?:700|800)-normal)-[\w-]+\.woff2$/.test(n));
      const links = fonts.map((n) => `<link rel="preload" href="/${n}" as="font" type="font/woff2" crossorigin>`).join('');
      // and the chosen language's own script fonts (heading + reading text), picked before first paint so a
      // Hindi / Tamil / ... headline doesn't repaint late (that repaint was the slow LCP); English needs none
      const scriptFonts: Record<string, RegExp[]> = {
        hi: [/anek-devanagari-devanagari-400/, /baloo-2-devanagari-600/],
        mr: [/anek-devanagari-devanagari-400/, /baloo-2-devanagari-600/],
        te: [/anek-telugu-telugu-400/, /baloo-tammudu-2-telugu-600/],
        kn: [/anek-kannada-kannada-400/, /baloo-tamma-2-kannada-600/],
        ta: [/anek-tamil-tamil-400/, /anek-tamil-tamil-600/],
        ml: [/anek-malayalam-malayalam-400/, /anek-malayalam-malayalam-600/],
        bn: [/anek-bangla-bengali-400/, /anek-bangla-bengali-600/],
        gu: [/anek-gujarati-gujarati-400/, /anek-gujarati-gujarati-600/],
        pa: [/anek-gurmukhi-gurmukhi-400/, /anek-gurmukhi-gurmukhi-600/],
        or: [/anek-odia-oriya-400/, /anek-odia-oriya-600/],
      };
      const woff = Object.keys(bundle).filter((n) => n.endsWith('.woff2'));
      const map = Object.fromEntries(
        Object.entries(scriptFonts).map(([lang, res]) => [lang, res.map((re) => woff.find((n) => re.test(n))).filter(Boolean).map((n) => `/${n}`)]),
      );
      const pick =
        `<script>(function(){try{var m=${JSON.stringify(map)};var q=new URLSearchParams(location.search).get('sample');` +
        `var l=q||localStorage.getItem('saathi.lang')||'hi';(m[l]||[]).forEach(function(h){var k=document.createElement('link');` +
        `k.rel='preload';k.as='font';k.type='font/woff2';k.crossOrigin='';k.href=h;document.head.appendChild(k);});}catch(e){}})();</script>`;
      source = source.replace('</title>', `</title>${links}${pick}`);
      html.source = source;
    },
  };
}

/** List every JS chunk (including lazy ones) so the service worker can precache them for offline use. */
function chunkList(): Plugin {
  return {
    name: 'saathi-chunk-list',
    apply: 'build',
    generateBundle(_opts, bundle) {
      // the seven extra-language chunks are left out: only the language someone picks is fetched,
      // and the service worker caches it then (cache-first for /assets/), so it still works offline
      const js = Object.keys(bundle).filter((n) => n.startsWith('assets/') && n.endsWith('.js') && !/^assets\/(?:ta|ml|mr|bn|gu|pa|or)-[\w-]+\.js$/.test(n));
      this.emitFile({ type: 'asset', fileName: 'precache.json', source: JSON.stringify(js.map((n) => `/${n}`)) });
    },
  };
}

export default defineConfig({
  plugins: [react(), inlineCss(), chunkList()],
  // Preact's React-compatible runtime: same components, ~35 KB less JS on slow phones
  resolve: {
    alias: {
      react: 'preact/compat',
      'react-dom/client': 'preact/compat/client',
      'react-dom': 'preact/compat',
      'react/jsx-runtime': 'preact/jsx-runtime',
      'react/jsx-dev-runtime': 'preact/jsx-dev-runtime',
    },
  },
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:8080' },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    target: 'es2020',  },
});
