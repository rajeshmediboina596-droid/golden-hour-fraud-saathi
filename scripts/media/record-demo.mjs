// Records a silent walkthrough of the Hindi sample flow: node scripts/record-demo.mjs [baseUrl]
// Output: docs/demo/demo-walkthrough.webm and public/demo-walkthrough.webm (shown on the site's /demo-video page);
// add voice-over from docs/demo/demo-script.md for the narrated version.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const base = process.argv[2] ?? 'http://localhost:8080';
const dir = path.resolve('docs/.video');
fs.rmSync(dir, { recursive: true, force: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  recordVideo: { dir, size: { width: 390, height: 844 } },
});
const page = await context.newPage();
await page.addInitScript(() => {
  localStorage.setItem('saathi.lang', 'hi');
  if ('speechSynthesis' in window) window.speechSynthesis.speak = () => undefined;
});
const pause = (ms) => page.waitForTimeout(ms);

await page.goto(`${base}/?mute=1&nosw=1`);
await pause(2500);
await page.getByTestId('sample-button').scrollIntoViewIfNeeded();
await pause(800);
await page.getByTestId('sample-button').click();
await page.getByTestId('result-screen').waitFor({ timeout: 60_000 });
await pause(3000); // the golden-hour timer and the summary
// the call coach: one line at a time, large text
await page.getByTestId('open-coach').scrollIntoViewIfNeeded();
await pause(800);
await page.getByTestId('open-coach').click();
for (let i = 0; i < 4; i++) {
  await pause(1600);
  await page.getByTestId('coach-next').click();
}
await pause(1200);
await page.getByTestId('coach-close').click();
await pause(800);
await page.evaluate(() => window.scrollTo({ top: 0 }));
await pause(800);
// slow scroll through the result
for (let y = 0; y < 3400; y += 120) {
  await page.mouse.wheel(0, 120);
  await pause(90);
}
await page.getByTestId('ack-input').scrollIntoViewIfNeeded();
await page.getByTestId('ack-input').pressSequentially('31211230012345', { delay: 60 });
await page.getByTestId('ack-save').click();
await pause(2000);
await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
await pause(2500);

const video = page.video();
await context.close();
await browser.close();
const out = path.resolve('docs/demo/demo-walkthrough.webm');
fs.copyFileSync(await video.path(), out);
fs.copyFileSync(out, path.resolve('public/demo-walkthrough.webm'));
fs.rmSync(dir, { recursive: true, force: true });
console.log('wrote', out, `${Math.round(fs.statSync(out).size / 1024)} KB`);
