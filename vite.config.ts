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
        delete bundle[name];
      }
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
    target: 'es2020',
  },
});
