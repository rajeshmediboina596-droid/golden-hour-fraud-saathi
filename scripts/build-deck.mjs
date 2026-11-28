// Renders docs/pitch-deck.md to a text-based PDF (docs/pitch-deck.pdf). Each "---" starts a new page.
import { chromium } from '@playwright/test';
import { marked } from 'marked';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const src = path.resolve('docs/pitch-deck.md');
const out = path.resolve('docs/pitch-deck.pdf');
const md = fs.readFileSync(src, 'utf8');
const pages = md.split(/\r?\n---\r?\n/).map((p) => `<section class="page">${marked.parse(p)}</section>`).join('\n');

const html = `<!doctype html><html><head><meta charset="utf-8"><base href="${pathToFileURL(path.dirname(src))}/">
<style>
  @page { size: A4 landscape; margin: 14mm 16mm; }
  body { font-family: Inter, "Noto Sans Devanagari", "Noto Sans Telugu", "Noto Sans Kannada", "Segoe UI", Arial, sans-serif; color: #334155; font-size: 12.5pt; line-height: 1.45; }
  .page { page-break-after: always; display: flow-root; }
  .page:last-child { page-break-after: auto; }
  h1 { color: #0B1F3A; font-size: 30pt; margin: 0 0 6pt; }
  h2 { color: #0B1F3A; font-size: 22pt; border-bottom: 3px solid #1D4ED8; padding-bottom: 4pt; margin: 0 0 10pt; }
  h3 { color: #1D4ED8; font-size: 14pt; margin: 10pt 0 4pt; }
  strong { color: #0B1F3A; }
  table { border-collapse: collapse; width: 100%; font-size: 11pt; }
  th, td { border: 1px solid #cbd5e1; padding: 5pt 7pt; text-align: left; vertical-align: top; }
  th { background: #EFF6FF; color: #0B1F3A; }
  img { max-height: 70mm; border: 1px solid #e2e8f0; border-radius: 8px; float: right; margin: 0 0 8pt 14pt; }
  li { margin: 2pt 0; }
  a { color: #1D4ED8; }
</style></head><body>${pages}</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage();
const tmp = path.resolve('docs/.deck.html');
fs.writeFileSync(tmp, html);
await page.goto(pathToFileURL(tmp).href, { waitUntil: 'networkidle' });
await page.pdf({ path: out, format: 'A4', landscape: true, printBackground: true });
// DECK_PREVIEW=dir also saves a PNG per page, to eyeball the layout
if (process.env.DECK_PREVIEW) {
  fs.mkdirSync(process.env.DECK_PREVIEW, { recursive: true });
  await page.emulateMedia({ media: 'print' });
  await page.setViewportSize({ width: 1123, height: 794 });
  const sections = await page.$$('section.page');
  for (const [i, s] of sections.entries()) await s.screenshot({ path: path.join(process.env.DECK_PREVIEW, `page-${i + 1}.png`) });
}
await browser.close();
fs.unlinkSync(tmp);
console.log('wrote', out);
