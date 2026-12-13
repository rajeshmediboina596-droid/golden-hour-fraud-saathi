// Regression audit for UI changes: screenshots, overflow in all 11 languages, touch targets,
// tel:1930 links, console errors and a 30-input off-script run through the assistant.
// Usage: node scripts/tools/regression-audit.mjs <baseUrl> <outDir>
//   e.g. node scripts/tools/regression-audit.mjs http://localhost:8099 docs/regression/after
// Writes <outDir>/*.png and <outDir>/audit.json. Needs a running production server (npm run build && npm start).
import { chromium } from '@playwright/test';
import fs from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:8080';
const out = process.argv[3] ?? 'docs/regression/audit';
fs.mkdirSync(out, { recursive: true });

const LANGS = ['en', 'hi', 'te', 'kn', 'ta', 'ml', 'mr', 'bn', 'gu', 'pa', 'or'];
const OTP = '482913';
const CARD = '4111 1111 1111 1111';
const browser = await chromium.launch();
const consoleErrors = [];

/** a fresh phone-sized page with the chosen language, silent speech and a fake recognizer */
async function open({ width = 390, height = 844, lang = 'en', query = '?demo=1&fast=1&mute=1', recognizer = 'silent', dark = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, colorScheme: dark ? 'dark' : 'light', isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && consoleErrors.push(`${lang}@${width}: ${m.text()}`));
  page.on('pageerror', (e) => consoleErrors.push(`${lang}@${width}: pageerror ${e.message}`));
  await page.addInitScript(
    ([l, rec]) => {
      localStorage.setItem('saathi.lang', l);
      if ('speechSynthesis' in window) window.speechSynthesis.speak = () => undefined;
      // a recognizer that starts and keeps listening (shows the listening state) but never hears anything
      class Silent {
        lang = '';
        continuous = false;
        interimResults = false;
        maxAlternatives = 1;
        onresult = null;
        onerror = null;
        onend = null;
        start() {
          if (rec === 'partial') setTimeout(() => this.onresult?.({ resultIndex: 0, results: { 0: { 0: { transcript: 'Abhi SBI ke naam se call aaya' }, isFinal: false, length: 1 }, length: 1 } }), 120);
        }
        stop() {
          this.onend?.();
        }
        abort() {}
      }
      window.SpeechRecognition = Silent;
      window.webkitSpeechRecognition = Silent;
    },
    [lang, recognizer],
  );
  await page.goto(`${base}/${query}`);
  if (query.includes('demo=1')) await page.waitForFunction(() => Boolean(window.__saathi));
  // the seven on-demand languages switch once their chunk has loaded
  await page.waitForFunction((l) => document.documentElement.lang === l, lang);
  return { ctx, page };
}

const toResult = async (page) => {
  await page.getByTestId('sample-button').click();
  await page.getByTestId('result-screen').waitFor({ timeout: 40_000 });
  await page.waitForTimeout(300);
  await page.evaluate(() => window.scrollTo(0, 0));
};

/** horizontal overflow: page scroll width, plus elements sticking out past the right edge (outside scroll rows) */
const overflow = (page) =>
  page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const pageOverflow = document.documentElement.scrollWidth - vw;
    const clipped = [];
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.right <= vw + 1) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.position === 'fixed') continue;
      // inside a sideways-scrolling row or a clipping box: fine
      let p = el.parentElement;
      let inScroller = false;
      while (p && p !== document.body) {
        const ox = getComputedStyle(p).overflowX;
        if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') {
          inScroller = true;
          break;
        }
        p = p.parentElement;
      }
      if (el.closest('.sr-only') || el.classList.contains('sr-only')) continue;
      if (!inScroller) clipped.push(`${el.tagName.toLowerCase()}${el.dataset.testid ? `[${el.dataset.testid}]` : ''} right=${Math.round(r.right)}`);
    }
    return { pageOverflow, clipped: clipped.slice(0, 8), clippedCount: clipped.length };
  });

/** controls smaller than 44x44 (text links inside running text are exempt) */
const smallTargets = (page) =>
  page.evaluate(() => {
    const bad = [];
    for (const el of document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=radio], [role=button], summary')) {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden' || el.closest('.sr-only')) continue;
      if (el.tagName === 'A' && el.closest('p, li') && cs.display === 'inline') continue;
      if (el.type === 'checkbox' || el.type === 'radio') continue; // the label is the target
      if (r.width < 43.5 || r.height < 43.5) bad.push(`${el.tagName.toLowerCase()}${el.dataset.testid ? `[${el.dataset.testid}]` : ''} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 24)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    return bad;
  });

const shot = (page, name, fullPage = false) => page.screenshot({ path: `${out}/${name}.png`, fullPage });
const results = { base, when: new Date().toISOString(), overflow: {}, smallTargets: {}, tel1930: {}, offscript: [], consoleErrors };

// ---------------------------------------------------------------- screenshots
{
  const { ctx, page } = await open({ query: '?mute=1' });
  await page.waitForTimeout(800);
  await shot(page, 'home-390-en');
  results.smallTargets.home = await smallTargets(page);
  results.tel1930.home = await page.locator('a[href="tel:1930"]').count();
  await page.getByTestId('mic-button').click();
  await page.waitForTimeout(400);
  await shot(page, 'listening-390-en');
  await ctx.close();
}
{
  const { ctx, page } = await open({ query: '?mute=1', recognizer: 'partial', lang: 'hi' });
  await page.getByTestId('mic-button').click();
  await page.waitForTimeout(500);
  await shot(page, 'listening-heard-390-hi');
  await ctx.close();
}
{
  const { ctx, page } = await open({ lang: 'hi' });
  await page.evaluate(() => window.__saathi.feed('Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye.'));
  await page.locator('[data-key="q.fraudsterId"]').waitFor();
  await page.waitForTimeout(300);
  await shot(page, 'complaint-question-390-hi');
  await ctx.close();
}
{
  const { ctx, page } = await open({ lang: 'hi' });
  await toResult(page);
  await shot(page, 'result-390-hi');
  await shot(page, 'result-full-390-hi', true);
  results.smallTargets.result = await smallTargets(page);
  results.tel1930.result = await page.locator('a[href="tel:1930"]').count();
  await ctx.close();
}
{
  const { ctx, page } = await open({ query: '?mute=1', dark: true });
  await page.waitForTimeout(800);
  await shot(page, 'home-390-en-dark');
  await ctx.close();
}
{
  const { ctx, page } = await open({ width: 1280, height: 860, query: '?mute=1' });
  await page.waitForTimeout(800);
  await shot(page, 'home-1280-en');
  await ctx.close();
}
for (const lang of ['te', 'hi', 'kn']) {
  for (const width of [320, 390]) {
    const { ctx, page } = await open({ width, height: width === 320 ? 640 : 844, lang, query: '?mute=1&demo=1&fast=1' });
    await page.waitForTimeout(600);
    await shot(page, `home-${width}-${lang}`);
    await toResult(page);
    await shot(page, `result-${width}-${lang}`);
    await ctx.close();
  }
}

// ---------------------------------------------------------------- overflow at 320px, all 11 languages
for (const lang of LANGS) {
  const o = {};
  const { ctx, page } = await open({ width: 320, height: 640, lang });
  await page.waitForTimeout(500);
  o.home = await overflow(page);
  await page.evaluate(() => window.__saathi.ask('Someone called from my bank and took 20000 rupees from my account'));
  await page.getByTestId('assist-reply').first().waitFor();
  o.assist = await overflow(page);
  await ctx.close();
  const c = await open({ width: 320, height: 640, lang });
  await c.page.evaluate(() => window.__saathi.feed('Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye.'));
  await c.page.locator('[data-key="q.fraudsterId"]').waitFor();
  o.complaint = await overflow(c.page);
  await c.ctx.close();
  const r = await open({ width: 320, height: 640, lang });
  await toResult(r.page);
  o.result = await overflow(r.page);
  await r.ctx.close();
  // the page that holds what used to sit below the home mic (added 13 Dec; skipped on builds without it)
  const h = await open({ width: 320, height: 640, lang, query: 'how-it-works?mute=1' });
  if (await h.page.getByTestId('page-how-it-works').count()) {
    await h.page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await h.page.waitForTimeout(300);
    o.howItWorks = await overflow(h.page);
    if (lang === 'en') results.smallTargets.howItWorks = await smallTargets(h.page);
  }
  await h.ctx.close();
  results.overflow[lang] = o;
  console.log('overflow', lang, JSON.stringify(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, `${v.pageOverflow}/${v.clippedCount}`]))));
}

// ---------------------------------------------------------------- 30 off-script inputs, each in a fresh conversation
const OFFSCRIPT = [
  ['en', 'hi'],
  ['en', 'helo i need help pls'],
  ['en', 'asdf qwerty zzz'],
  ['en', 'I am so scared, my husband will kill me, all our savings are gone'],
  ['en', 'someone hacked my whatsapp and is asking my friends for money'],
  ['en', 'my phone was stolen in the bus and it has gpay'],
  ['en', `the caller asked for otp ${OTP} and I gave it`],
  ['en', `they took my card number ${CARD} and cvv`],
  ['en', 'loan app people are sending my morphed photos to my contacts'],
  ['en', 'police officer on video call says I am under digital arrest'],
  ['en', 'got a job offer on telegram, paid 5000 registration fee'],
  ['en', 'my sim stopped working suddenly and then money went from bank'],
  ['en', 'whats the weather today'],
  ['en', 'thank you'],
  ['en', 'someone is threatening to leak my private video unless i pay'],
  ['hi', 'mere khate se 10000 rupaye kat gaye, kya karu'],
  ['hi', 'मेरे खाते से पैसे कट गए, किसी ने बैंक वाला बनकर फोन किया'],
  ['hi', 'namaste'],
  ['hi', 'मैंने एक लिंक पर क्लिक किया और ओटीपी आया'],
  ['hi', 'bhai mera instagram hack ho gaya'],
  ['te', 'నా ఖాతా నుండి డబ్బు పోయింది'],
  ['te', 'naa phone poyindi, phonepe undi'],
  ['te', 'నమస్కారం'],
  ['te', 'ఎవరో బ్యాంక్ నుండి అని కాల్ చేసి OTP అడిగారు'],
  ['kn', 'ನನ್ನ ಖಾತೆಯಿಂದ ಹಣ ಹೋಗಿದೆ'],
  ['kn', 'yaaro call madi otp kelidru, 5000 hogide'],
  ['kn', 'ನಮಸ್ಕಾರ'],
  ['en', 'qr code scan kiya aur paise chale gaye 2000'],
  ['en', 'i dont know what happened, my account balance is zero'],
  ['en', `UPI fraud 24999 SBI, also my otp is ${OTP} and card ${CARD}`],
];
{
  const { ctx, page } = await open({ query: '?demo=1&fast=1&mute=1' });
  for (const [lang, text] of OFFSCRIPT) {
    await page.evaluate((l) => {
      localStorage.clear();
      localStorage.setItem('saathi.lang', l);
    }, lang);
    await page.reload();
    await page.waitForFunction(() => Boolean(window.__saathi));
    await page.evaluate((t) => window.__saathi.ask(t), text);
    await page.getByTestId('assist-reply').first().waitFor({ timeout: 15_000 });
    const reply = (await page.getByTestId('assist-reply').last().innerText()).trim();
    const chat = await page.getByTestId('assist-messages').innerText();
    results.offscript.push({ lang, input: text, reply: reply.slice(0, 160), replyLength: reply.length, leaked: chat.includes(OTP) || chat.replace(/\s/g, '').includes(CARD.replace(/\s/g, '')) });
  }
  await ctx.close();
}
const replies = results.offscript.map((r) => r.reply);
results.offscriptSummary = {
  inputs: OFFSCRIPT.length,
  answered: results.offscript.filter((r) => r.replyLength > 20).length,
  distinct: new Set(replies).size,
  leaks: results.offscript.filter((r) => r.leaked).length,
};

await browser.close();
fs.writeFileSync(`${out}/audit.json`, JSON.stringify(results, null, 2));
const maxOverflow = Math.max(...Object.values(results.overflow).flatMap((o) => Object.values(o).map((v) => Math.max(v.pageOverflow, v.clippedCount))));
console.log(JSON.stringify({ offscript: results.offscriptSummary, maxOverflowOrClipped: maxOverflow, smallTargets: Object.fromEntries(Object.entries(results.smallTargets).map(([k, v]) => [k, v.length])), tel1930: results.tel1930, consoleErrors: consoleErrors.length }, null, 1));
