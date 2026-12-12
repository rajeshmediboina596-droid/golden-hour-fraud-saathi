// Renders the A4 project document (docs/pitch/source/document.html) to a text-based PDF (docs/pitch/project-document.pdf),
// with a running footer and page numbers.
import { chromium } from '@playwright/test';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const src = path.resolve('docs/pitch/source/document.html');
const out = path.resolve('docs/pitch/project-document.pdf');

const footer = `<div style="width:100%;font:8px Arial,sans-serif;color:#6B6560;padding:0 20mm;display:flex;justify-content:space-between">
  <span>Golden-Hour Fraud Saathi: project document</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(src).href, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.pdf({ path: out, format: 'A4', printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: footer });
await browser.close();

console.log('wrote', out);
