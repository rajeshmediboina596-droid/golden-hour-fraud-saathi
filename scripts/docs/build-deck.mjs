// Renders the designed 16:9 slide deck (docs/pitch/source/deck.html) to a text-based PDF (docs/pitch/pitch-deck.pdf).
// All key points are real text in the PDF, not images. docs/pitch/pitch-deck.md keeps the same content as plain Markdown.
// DECK_PREVIEW=dir also saves a PNG per slide, to eyeball the layout.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const src = path.resolve('docs/pitch/source/deck.html');
const out = path.resolve('docs/pitch/pitch-deck.pdf');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(pathToFileURL(src).href, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.pdf({ path: out, width: '1280px', height: '720px', printBackground: true, preferCSSPageSize: true });
if (process.env.DECK_PREVIEW) {
  fs.mkdirSync(process.env.DECK_PREVIEW, { recursive: true });
  const slides = await page.$$('section.slide');
  for (const [i, s] of slides.entries()) await s.screenshot({ path: path.join(process.env.DECK_PREVIEW, `slide-${i + 1}.png`) });
}
await browser.close();
console.log('wrote', out);
