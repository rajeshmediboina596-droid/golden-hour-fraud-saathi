// Prints the production bundle size from dist/ (run after `npm run build:web`): node scripts/tools/bundle-size.mjs
import fs from 'node:fs';
import zlib from 'node:zlib';

const gz = (b) => zlib.gzipSync(b).length;
let js = 0;
let jsGz = 0;
let fonts = 0;
let entry = null;
for (const f of fs.readdirSync('dist/assets')) {
  const b = fs.readFileSync(`dist/assets/${f}`);
  if (f.endsWith('.js')) {
    js += b.length;
    jsGz += gz(b);
    if (/^index-.*\.js$/.test(f)) entry = { file: f, raw: b.length, gzip: gz(b) };
  } else fonts += b.length;
}
const html = fs.readFileSync('dist/index.html');
const css = (html.toString().match(/<style[^>]*>[\s\S]*?<\/style>/g) ?? []).join('').length;
console.log(JSON.stringify({ jsTotalRaw: js, jsTotalGzip: jsGz, entryJs: entry, indexHtmlRaw: html.length, indexHtmlGzip: gz(html), inlineCss: css, fontsAndOther: fonts }, null, 1));
