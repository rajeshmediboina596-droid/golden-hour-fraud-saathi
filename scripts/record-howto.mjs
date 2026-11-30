// "How to use Saathi" video: drives the real site in Chrome with a visible cursor and captions,
// captures 1080p frames over the DevTools screencast, and encodes a VP9 WebM (YouTube accepts it)
// plus a matching .srt subtitle file.
//
//   npm run build && SARVAM_API_KEY= node dist-server/index.js   (offline mode: no AI keys)
//   node scripts/record-howto.mjs [baseUrl]
//
// Output: docs/video/saathi-how-to-use.webm and docs/video/saathi-how-to-use.srt
// The microphone is simulated (the browser "hears" the sentence word by word); everything else is the real app.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const base = process.argv[2] ?? 'http://localhost:8080';
const OUT = path.resolve('docs/video');
const FRAMES = path.join(OUT, '.frames');
fs.rmSync(FRAMES, { recursive: true, force: true });
fs.mkdirSync(FRAMES, { recursive: true });

// Playwright's own ffmpeg build (mjpeg in, VP9 WebM out): no extra download needed
function findFfmpeg() {
  const root = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(os.homedir(), process.platform === 'win32' ? 'AppData/Local/ms-playwright' : '.cache/ms-playwright');
  const dirs = fs.readdirSync(root).filter((d) => d.startsWith('ffmpeg-')).sort().reverse();
  for (const d of dirs) for (const f of ['ffmpeg-win64.exe', 'ffmpeg-linux', 'ffmpeg-mac']) if (fs.existsSync(path.join(root, d, f))) return path.join(root, d, f);
  throw new Error('Playwright ffmpeg not found: run `npx playwright install ffmpeg`');
}

const STORY = 'Someone called me just now saying he was from SBI. I shared the OTP and 24,999 rupees were debited from my account.';
const NUMBER = 'The number was 98765 43210';
const SMS = 'Dear UPI user A/C X4821 debited by 24999.00 on date 27Nov26 trf to RAKESH SHARMA Refno 633112345678. If not u? call 1800111109. -SBI';

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5, colorScheme: 'light' });

await context.addInitScript(() => {
  localStorage.setItem('saathi.lang', localStorage.getItem('saathi.lang') || 'en');
  localStorage.setItem('saathi.theme', 'light');
  if ('speechSynthesis' in window) window.speechSynthesis.speak = () => undefined;
  // the phone's share sheet: pretend the person picked WhatsApp
  Object.defineProperty(navigator, 'share', { configurable: true, value: () => new Promise((r) => setTimeout(r, 400)) });

  // A microphone that "hears" window.__say word by word, like real speech recognition
  class FakeRecognition {
    lang = '';
    continuous = false;
    interimResults = false;
    maxAlternatives = 1;
    onresult = null;
    onerror = null;
    onend = null;
    start() {
      const words = String(window.__say || '').split(' ');
      let i = 0;
      const tick = () => {
        i++;
        const text = words.slice(0, i).join(' ');
        const final = i >= words.length;
        const result = { 0: { transcript: text }, isFinal: final, length: 1 };
        this.onresult?.({ resultIndex: 0, results: { 0: result, length: 1 } });
        if (final) setTimeout(() => this.onend?.(), 300);
        else setTimeout(tick, 190);
      };
      setTimeout(tick, 500);
    }
    stop() {}
    abort() {}
  }
  window.SpeechRecognition = FakeRecognition;
  window.webkitSpeechRecognition = FakeRecognition;

  // captions, a visible cursor and title cards (drawn above everything, never clickable)
  const ready = () => {
    const css = document.createElement('style');
    css.textContent = `
      #__cap{position:fixed;left:50%;bottom:92px;transform:translateX(-50%);max-width:980px;width:max-content;padding:14px 26px;border-radius:18px;
        background:rgba(24,25,26,.94);color:#fff;font:700 25px/1.35 Manrope,Inter,system-ui,sans-serif;text-align:center;z-index:2147483646;
        box-shadow:0 14px 40px rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.14);pointer-events:none;opacity:0;transition:opacity .25s}
      #__cur{position:fixed;left:640px;top:420px;width:28px;height:28px;z-index:2147483647;pointer-events:none;transition:left .55s cubic-bezier(.22,1,.36,1),top .55s cubic-bezier(.22,1,.36,1)}
      #__cur::after{content:'';position:absolute;left:-14px;top:-14px;width:56px;height:56px;border-radius:50%;background:rgba(135,72,45,.35);transform:scale(0);opacity:0}
      #__cur.click::after{animation:__ripple .5s ease-out}
      @keyframes __ripple{0%{transform:scale(.2);opacity:1}100%{transform:scale(1.2);opacity:0}}
      #__card{position:fixed;inset:0;z-index:2147483645;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-align:center;
        background:radial-gradient(60% 60% at 80% 10%,rgba(232,150,80,.30),transparent 70%),#18191A;color:#fff;font-family:Manrope,Inter,system-ui,sans-serif;opacity:0;transition:opacity .4s;pointer-events:none}
      #__card h1{font-size:76px;font-weight:800;letter-spacing:-.02em;margin:0;color:#fff}
      #__cap.top{bottom:auto;top:24px}
      #__card p{font-size:30px;font-weight:600;color:#e7e5e4;margin:0;max-width:960px;line-height:1.35}
      #__card small{font-size:22px;color:#fcd34d;font-weight:700}`;
    document.head.append(css);
    const cap = document.createElement('div');
    cap.id = '__cap';
    const cur = document.createElement('div');
    cur.id = '__cur';
    cur.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24"><path d="M4 2l15 11-6.5 1.2L16 21l-3 1.4-3.6-6.8L4 20z" fill="#fff" stroke="#18191A" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    const card = document.createElement('div');
    card.id = '__card';
    document.body.append(cap, cur, card);
    window.__caption = (t, top) => {
      cap.classList.toggle('top', Boolean(top));
      cap.textContent = t || '';
      cap.style.opacity = t ? '1' : '0';
    };
    window.__cursor = (x, y) => {
      cur.style.left = `${x}px`;
      cur.style.top = `${y}px`;
    };
    window.__click = () => {
      cur.classList.remove('click');
      void cur.offsetWidth;
      cur.classList.add('click');
    };
    window.__card = (html) => {
      card.innerHTML = html || '';
      card.style.opacity = html ? '1' : '0';
    };
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
});

const page = await context.newPage();
const pause = (ms) => page.waitForTimeout(ms);

// ---- frame capture ----
const cdp = await context.newCDPSession(page);
const frames = [];
cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
  const file = path.join(FRAMES, `${String(frames.length).padStart(6, '0')}.jpg`);
  fs.writeFileSync(file, Buffer.from(data, 'base64'));
  frames.push([metadata.timestamp, file]);
  await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
});

// ---- captions (also written as .srt) ----
const cues = [];
let t0 = 0;
const now = () => Date.now() / 1000 - t0;
async function caption(text, top = false) {
  const last = cues[cues.length - 1];
  // the same caption moved (bottom <-> top) is still one cue
  if (!(last && last.end === undefined && last.text === text)) {
    if (last && last.end === undefined) last.end = now();
    if (text) cues.push({ start: now(), text });
  }
  await page.evaluate(([t, tp]) => window.__caption(t, tp), [text, top]);
}
async function card(html, text) {
  const last = cues[cues.length - 1];
  if (last && last.end === undefined) last.end = now();
  if (text) cues.push({ start: now(), text });
  await page.evaluate((h) => window.__card(h), html);
}

async function pointAt(locator, scroll = true) {
  if (scroll) await locator.scrollIntoViewIfNeeded();
  // wait for any smooth scroll to settle before measuring
  let box = await locator.boundingBox();
  for (let i = 0; i < 10; i++) {
    await pause(120);
    const next = await locator.boundingBox();
    if (box && next && Math.abs(next.y - box.y) < 1) break;
    box = next;
  }
  if (!box) return;
  await page.evaluate(([x, y]) => window.__cursor(x, y), [box.x + box.width / 2, box.y + box.height / 2]);
  await pause(650);
}
async function clickOn(locator, scroll = true) {
  await pointAt(locator, scroll);
  await page.evaluate(() => window.__click());
  await pause(180);
  await locator.click();
}
async function speak(text) {
  await page.evaluate((t) => (window.__say = t), text);
  // the mic sits in the sticky dock: point at it without scrolling the conversation away
  await clickOn(page.getByTestId('mic-button').first(), false);
}
async function smoothScroll(by, steps = 12) {
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, by / steps);
    await pause(45);
  }
}

// ---------------------------------------------------------------- the walkthrough
await page.goto(`${base}/?nosw=1`);
await page.getByTestId('hero').waitFor();
await pause(1500);
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
t0 = Date.now() / 1000;

await card(
  '<h1>Saathi</h1><p>How to report a UPI or fake bank-call fraud in the golden hour</p><small>Free · 11 Indian languages · works offline</small>',
  'Saathi: how to report a UPI or fake bank-call fraud in the golden hour.',
);
await pause(4500);
await card('');
await pause(500);

await caption('Lost money to a UPI scam or a fake bank call? Open Saathi on any phone or computer. No app, no sign-up.');
await pause(5500);

await caption('Pick your language: Saathi speaks 11 Indian languages.');
await clickOn(page.getByTestId('lang-hi'));
await pause(2600);
await clickOn(page.getByTestId('lang-en'));
await pause(1200);

await caption('Tap the mic and say what happened, in your own words.');
await speak(STORY);
await page.locator('[data-testid="assist-reply"]').first().waitFor({ timeout: 30_000 });
await pause(1500);

await caption('Saathi tells you what to do first: protect your account, then report.');
await smoothScroll(420);
await pause(3500);
await smoothScroll(420);
await pause(2500);

await caption('Tap “Prepare my complaint”.');
await clickOn(page.getByTestId('assist-prepare').last());
await page.locator('[data-key="q.fraudsterId"]').waitFor({ timeout: 30_000 });
await pause(800);

await caption('It has already picked out the amount, bank, time and type of fraud.');
await pointAt(page.getByTestId('field-amount'));
await pause(4000);

await caption('It asks only for what is missing, one question at a time.');
await page.locator('[data-key="q.fraudsterId"]').evaluate((el) => el.scrollIntoView({ block: 'center' }));
await pause(1500);
await speak(NUMBER);
await page.getByTestId('sms-input').waitFor({ timeout: 30_000 });
await pause(2000);

await caption('Paste the debit SMS from your bank: the UTR number is found for you.');
await clickOn(page.getByTestId('sms-input'));
await page.getByTestId('sms-input').pressSequentially(SMS, { delay: 6 });
await pause(600);
await clickOn(page.getByTestId('sms-submit'));
await page.getByTestId('prepare-button').waitFor({ timeout: 30_000 });
await pause(2500);

await caption('Tap “Prepare my complaint” again.');
await clickOn(page.getByTestId('prepare-button'));
await page.getByTestId('result-screen').waitFor({ timeout: 30_000 });
await page.evaluate(() => window.scrollTo({ top: 0 }));
await pause(600);

await caption('Your complaint is ready. The golden-hour timer shows how urgent the call is.');
await pointAt(page.getByTestId('golden-timer'));
await pause(4500);

await caption('Call 1930, the cyber fraud helpline, straight from here.');
await pointAt(page.getByTestId('call-1930'));
await pause(4000);

await caption('On the call, read this script. The call coach shows one line at a time, in big text.');
await pointAt(page.getByTestId('call-script'));
await pause(2500);
await clickOn(page.getByTestId('open-coach'));
await caption('The call coach: one line at a time, in big text. Numbers are read digit by digit.', true);
for (let i = 0; i < 3; i++) {
  await pause(1700);
  await clickOn(page.getByTestId('coach-next'));
}
await pause(1600);
await clickOn(page.getByTestId('coach-close'));
await caption('');
await pause(800);

await caption('Send it to a family member who can make the call for you.');
await clickOn(page.getByTestId('share-family'));
await pause(3500);

await caption('The complaint is ready to paste on cybercrime.gov.in, with a letter for your bank.');
await page.locator('#sec-complaint').scrollIntoViewIfNeeded();
await pause(3500);
await page.locator('#sec-letter').scrollIntoViewIfNeeded();
await pause(3500);

await caption('After the call, save the acknowledgement number. Saathi shows what to do next.');
await clickOn(page.getByTestId('ack-input'));
await page.getByTestId('ack-input').pressSequentially('31211230012345', { delay: 60 });
await clickOn(page.getByTestId('ack-save'));
await pause(3500);

await caption('Saathi never asks for your OTP or PIN, and hides them if you type one.');
await clickOn(page.getByTestId('back-to-chat'));
await pause(800);
const input = page.getByTestId('text-input');
if (!(await input.isVisible())) await clickOn(page.getByTestId('type-toggle'));
await clickOn(input);
const before = await page.locator('[data-testid="assist-reply"]').count();
await input.pressSequentially('They also asked for my OTP 482913', { delay: 45 });
await clickOn(page.getByTestId('text-send'));
await page.waitForFunction((n) => document.querySelectorAll('[data-testid="assist-reply"]').length > n, before, { timeout: 30_000 });
await caption('Saathi never asks for your OTP or PIN, and hides them if you type one.', true);
await page.locator('[data-testid="assist-reply"]').last().evaluate((el) => el.scrollIntoView({ block: 'start' }));
await page.mouse.wheel(0, -160);
await pause(4500);

await caption('Learn more on the site: the problem, why voice, who it’s for, and a demo in every language.');
const nav = page.getByTestId('site-header').getByRole('navigation');
await clickOn(nav.getByRole('link', { name: 'The problem' }));
await pause(2000);
await smoothScroll(500);
await pause(1500);
await clickOn(nav.getByRole('link', { name: 'Who it’s for' }));
await pause(2600);
await clickOn(nav.getByRole('link', { name: 'Try the demo' }));
await pause(3000);
await caption('');

await card(
  '<h1>Saathi</h1><p>We prepare the complaint so the 1930 call succeeds the first time.</p><small>Real reporting: 1930 · cybercrime.gov.in</small><p style="font-size:24px;color:#a8a29e">golden-hour-fraud-saathi.vercel.app</p>',
  'Saathi prepares the complaint so the 1930 call succeeds the first time. Real reporting: 1930 or cybercrime.gov.in.',
);
await pause(5500);
const end = now();
const lastCue = cues[cues.length - 1];
if (lastCue && lastCue.end === undefined) lastCue.end = end;
await cdp.send('Page.stopScreencast');
await pause(300);
await browser.close();

// ---------------------------------------------------------------- encode: 30 fps, VP9, 1080p
const FPS = 30;
const first = frames[0][0];
const total = Math.ceil((first + end - first) * FPS);
const ffmpeg = spawn(
  findFfmpeg(),
  ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', 'pipe:0', '-c:v', 'libvpx-vp9', '-crf', '32', '-b:v', '0', '-deadline', 'good', '-cpu-used', '4', '-row-mt', '1', '-pix_fmt', 'yuv420p', path.join(OUT, 'saathi-how-to-use.webm')],
  { stdio: ['pipe', 'inherit', 'inherit'] },
);
let k = 0;
let cache = [-1, null];
for (let i = 0; i < total; i++) {
  const t = first + i / FPS;
  while (k + 1 < frames.length && frames[k + 1][0] <= t) k++;
  if (cache[0] !== k) cache = [k, fs.readFileSync(frames[k][1])];
  if (!ffmpeg.stdin.write(cache[1])) await new Promise((r) => ffmpeg.stdin.once('drain', r));
}
ffmpeg.stdin.end();
await new Promise((r, j) => ffmpeg.on('close', (c) => (c === 0 ? r() : j(new Error(`ffmpeg exited ${c}`)))));
fs.rmSync(FRAMES, { recursive: true, force: true });

// ---------------------------------------------------------------- subtitles
const ts = (s) => {
  const ms = Math.max(0, Math.round(s * 1000));
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
fs.writeFileSync(
  path.join(OUT, 'saathi-how-to-use.srt'),
  cues.map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end ?? end)}\n${c.text}\n`).join('\n'),
);
// WebVTT for the site's <video> captions, and copies the site serves
fs.writeFileSync(
  path.join(OUT, 'saathi-how-to-use.vtt'),
  'WEBVTT\n\n' + cues.map((c) => `${ts(c.start).replace(',', '.')} --> ${ts(c.end ?? end).replace(',', '.')}\n${c.text}\n`).join('\n'),
);
fs.copyFileSync(path.join(OUT, 'saathi-how-to-use.webm'), path.resolve('public/saathi-how-to-use.webm'));
fs.copyFileSync(path.join(OUT, 'saathi-how-to-use.vtt'), path.resolve('public/saathi-how-to-use.vtt'));
const size = fs.statSync(path.join(OUT, 'saathi-how-to-use.webm')).size;
console.log(`wrote docs/video/saathi-how-to-use.webm (${(size / 1048576).toFixed(1)} MB, ${end.toFixed(0)} s, ${frames.length} captured frames) and .srt (${cues.length} captions)`);
