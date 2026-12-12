// Captures README / deck screenshots from a running server: npm run screenshots [-- baseUrl]
import { chromium } from '@playwright/test';
import fs from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:8080';
const out = process.env.SHOT_DIR ?? 'docs/screenshots';
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const silence = () => {
  if ('speechSynthesis' in window) window.speechSynthesis.speak = () => undefined;
};

async function shot(name, { width = 390, height = 844, lang = 'hi', steps = async () => {}, fullPage = false, dark = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light' });
  const page = await ctx.newPage();
  await page.addInitScript(silence);
  await page.addInitScript((l) => localStorage.setItem('saathi.lang', l), lang);
  await page.goto(`${base}/?demo=1&mute=1`);
  await steps(page);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/${name}.png`, fullPage });
  await ctx.close();
  console.log('saved', name);
}

const feed = (page, text) => page.evaluate((t) => window.__saathi.feed(t), text);
/** the open-ended assistant (default screen) */
const ask = async (page, text) => {
  const n = await page.locator('[data-testid="assist-reply"]').count();
  await page.evaluate((t) => window.__saathi.ask(t), text);
  await page.waitForFunction((k) => document.querySelectorAll('[data-testid="assist-reply"]').length > k, n);
  await page.evaluate(() => window.scrollTo(0, 0));
};

await shot('01-home-hindi');
await shot('02-home-telugu', { lang: 'te' });
await shot('03-chat-question', {
  steps: async (p) => {
    await feed(p, 'Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye.');
    await p.waitForSelector('[data-key="q.fraudsterId"]');
  },
});
await shot('04-sms-step', {
  steps: async (p) => {
    await feed(p, 'Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye.');
    await p.waitForSelector('[data-key="q.fraudsterId"]');
    await feed(p, 'Jis number se call aaya wo 98765 43210 tha');
    await p.waitForSelector('[data-testid="sms-input"]');
    await p.fill('[data-testid="sms-input"]', 'Dear UPI user A/C X4821 debited by 24999.00 on date 27Nov26 trf to RAKESH SHARMA Refno 633112345678. -SBI');
  },
});
const toResult = async (p) => {
  await p.click('[data-testid="sample-button"]');
  await p.waitForSelector('[data-testid="result-screen"]', { timeout: 40000 });
};
await shot('05-result-top', { steps: toResult });
await shot('06-result-full', { steps: toResult, fullPage: true });
await shot('07-desktop', { width: 1280, height: 860, lang: 'en' });
await shot('08-kannada-result', { lang: 'kn', steps: toResult, fullPage: true });

await shot('09-assistant-hindi', {
  steps: async (p) => {
    await ask(p, 'Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye.');
    // a full-page capture would paint the sticky composer mid-page: let it sit at the end instead
    await p.addStyleTag({ content: '.sticky { position: static !important; }' });
  },
  fullPage: true,
});
await shot('10-assistant-multi', { lang: 'en', steps: (p) => ask(p, 'my phone was stolen and someone did upi transactions from my account') });
await shot('11-assistant-telugu-dark', { lang: 'te', dark: true, steps: (p) => ask(p, 'నా వాట్సాప్ హ్యాక్ అయింది, స్నేహితులకు డబ్బు అడుగుతూ మెసేజ్‌లు వెళ్తున్నాయి') });
await shot('12-home-dark', { lang: 'en', dark: true });


// 13: the call companion, with a fake recognizer standing in for the 1930 officer on speaker
await shot('13-call-companion', {
  lang: 'en',
  steps: async (p) => {
    await p.addInitScript(() => {
      class Officer {
        heard = false;
        start() {
          if (this.heard) return;
          this.heard = true;
          setTimeout(() => this.onresult?.({ resultIndex: 0, results: { 0: { 0: { transcript: 'Please tell me the UTR number' }, isFinal: true, length: 1 }, length: 1 } }), 300);
        }
        stop() { this.onend?.(); }
        abort() {}
      }
      window.SpeechRecognition = Officer;
      window.webkitSpeechRecognition = Officer;
    });
    await p.reload();
    await toResult(p);
    await p.click('[data-testid="open-companion"]');
    await p.waitForSelector('[data-testid="companion-value"]', { timeout: 10000 });
  },
});
// 14: the send kit (the portal form, field by field)
await shot('14-send-kit', { lang: 'en', steps: async (p) => { await toResult(p); await p.locator('[data-testid="send-kit"]').scrollIntoViewIfNeeded(); } });

await browser.close();
