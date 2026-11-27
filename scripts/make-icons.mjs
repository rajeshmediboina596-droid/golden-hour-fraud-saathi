// Renders the PWA icons (PNG) from the shield logo: node scripts/make-icons.mjs
import { chromium } from '@playwright/test';

const shield = (pad) => `<!doctype html><html><body style="margin:0">
<div style="width:512px;height:512px;background:linear-gradient(135deg,#0B1F3A,#1E3A64);display:flex;align-items:center;justify-content:center">
<svg viewBox="0 0 64 64" width="${512 - pad * 2}" height="${512 - pad * 2}"><path fill="#3B6CF0" d="M32 4 8 13v17c0 15 10 26 24 30 14-4 24-15 24-30V13L32 4z"/><path fill="#fff" d="M28.5 40.5 19 31l3.5-3.5 6 6 13-13L45 24z"/></svg>
</div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
for (const [name, pad, size] of [
  ['icon-512.png', 96, 512],
  ['icon-maskable-512.png', 150, 512],
  ['icon-192.png', 96, 192],
  ['apple-touch-icon.png', 96, 180],
]) {
  await page.setContent(shield(pad));
  await page.setViewportSize({ width: 512, height: 512 });
  const buf = await page.screenshot({ type: 'png' });
  if (size === 512) {
    (await import('node:fs')).writeFileSync(`public/${name}`, buf);
  } else {
    // downscale by rendering the PNG into a sized <img>
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<body style="margin:0"><img src="data:image/png;base64,${buf.toString('base64')}" width="${size}" height="${size}"></body>`);
    await page.screenshot({ path: `public/${name}`, type: 'png' });
  }
  console.log('wrote public/' + name);
}
await browser.close();
