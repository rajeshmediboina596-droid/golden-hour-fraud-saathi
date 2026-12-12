// Renders public/og-image.png (1200x630), the link-preview image for WhatsApp, X, LinkedIn.
// Run: node scripts/og-image.mjs   (uses the self-hosted Manrope / Inter files, no network)
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const font = (p) => `data:font/woff2;base64,${fs.readFileSync(path.join(root, 'node_modules', p)).toString('base64')}`;
const manrope = font('@fontsource/manrope/files/manrope-latin-800-normal.woff2');
const manrope7 = font('@fontsource/manrope/files/manrope-latin-700-normal.woff2');
const inter = font('@fontsource/inter/files/inter-latin-400-normal.woff2');

const html = `<!doctype html><html><head><style>
@font-face { font-family: Manrope; font-weight: 800; src: url(${manrope}) format('woff2'); }
@font-face { font-family: Manrope; font-weight: 700; src: url(${manrope7}) format('woff2'); }
@font-face { font-family: Inter; font-weight: 400; src: url(${inter}) format('woff2'); }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; background: #18191A; color: #fff; font-family: Inter, sans-serif; overflow: hidden; position: relative; }
.glow { position: absolute; right: -160px; top: -200px; width: 640px; height: 640px; border-radius: 50%; background: radial-gradient(circle, rgba(192,117,79,.38), rgba(192,117,79,0) 70%); }
.wrap { position: absolute; inset: 0; padding: 72px 80px; display: flex; flex-direction: column; }
.brand { display: flex; align-items: center; gap: 18px; }
.logo { width: 72px; height: 72px; border-radius: 20px; background: linear-gradient(135deg, #C0754F, #87482D); display: flex; align-items: center; justify-content: center; }
.name { font-family: Manrope; font-weight: 800; font-size: 40px; letter-spacing: -.5px; }
.tag { font-size: 20px; color: #F3DFD3; margin-top: 2px; }
h1 { font-family: Manrope; font-weight: 800; font-size: 56px; line-height: 1.08; letter-spacing: -1.2px; margin-top: 40px; max-width: 900px; }
h1 em { font-style: normal; color: #E9A27B; }
.sub { font-size: 25px; color: #D6D3D1; margin-top: 18px; max-width: 880px; line-height: 1.4; }
.chips { margin-top: auto; display: flex; gap: 14px; }
.chip { font-family: Manrope; font-weight: 700; font-size: 21px; padding: 12px 22px; border-radius: 999px; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.16); }
.chip.red { background: #DC2626; border-color: #DC2626; }
</style></head><body><div class="glow"></div><div class="wrap">
<div class="brand"><div class="logo"><svg width="40" height="40" viewBox="0 0 64 64"><path fill="#fff" d="M32 4 8 13v17c0 15 10 26 24 30 14-4 24-15 24-30V13L32 4z"/><path fill="#87482D" d="M28.5 40.5 19 31l3.5-3.5 6 6 13-13L45 24z"/></svg></div>
<div><div class="name">Saathi</div><div class="tag">Fraud complaint helper</div></div></div>
<h1>Cheated by a UPI or fake bank call? <em>Speak.</em> Your 1930 complaint is ready in a minute.</h1>
<p class="sub">Tell it in your own language. Saathi prepares the complaint, the call script and the bank letter.</p>
<div class="chips"><span class="chip red">Call 1930</span><span class="chip">11 Indian languages</span><span class="chip">Free</span><span class="chip">Never asks for your OTP</span></div>
</div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
const out = path.join(root, 'public', 'og-image.png');
await page.screenshot({ path: out, type: 'png' });
await browser.close();
console.log('wrote', path.relative(root, out), fs.statSync(out).size, 'bytes');
