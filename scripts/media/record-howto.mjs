// "How to use Saathi" video, step 2: drives the real site in Chrome with a visible cursor and captions
// timed to the narration (scripts/media/howto-narration.json), and captures 1080p frames over the DevTools screencast.
//
//   npm run build && SARVAM_API_KEY= node dist-server/index.js   (offline mode: no AI keys)
//   node scripts/record-howto.mjs [baseUrl]
//
// Output: docs/video/.frames (1080p JPEG frames + frames.json), docs/video/saathi-how-to-use.srt / .vtt and
// docs/video/cues.json. scripts/media/howto-mux.mjs then encodes the MP4 with the voice-over.
// The microphone is simulated (the browser "hears" the sentence word by word); everything else is the real app.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const base = process.argv[2] ?? 'http://localhost:8080';
const OUT = path.resolve('docs/video');
const FRAMES = path.join(OUT, '.frames');
fs.rmSync(FRAMES, { recursive: true, force: true });
fs.mkdirSync(FRAMES, { recursive: true });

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

// ---- narration-driven captions (also written as .srt / .vtt, and cues.json for the voice-over) ----
// each scene keeps its caption at least as long as its narration line takes to speak
const LINES = JSON.parse(fs.readFileSync(path.resolve('scripts/media/howto-narration.json'), 'utf8'));
const NARRATION = path.resolve('docs/video/narration');
function wavSeconds(file) {
  const b = fs.readFileSync(file);
  let off = 12;
  let byteRate = 0;
  while (off < b.length - 8) {
    const id = b.toString('ascii', off, off + 4);
    const len = b.readUInt32LE(off + 4);
    if (id === 'fmt ') byteRate = b.readUInt32LE(off + 16);
    if (id === 'data') return len / byteRate;
    off += 8 + len + (len % 2);
  }
  throw new Error(`no audio data in ${file}`);
}
const DUR = LINES.map((_, i) => wavSeconds(path.join(NARRATION, `${String(i).padStart(2, '0')}.wav`)));
const cues = [];
let t0 = 0;
const now = () => Date.now() / 1000 - t0;
let need = 0;
let shownAt = 0;
async function settle() {
  const left = need - (now() - shownAt);
  if (left > 0) await pause(left * 1000);
}
function open(i) {
  const last = cues[cues.length - 1];
  if (last && last.end === undefined) last.end = now();
  if (i === null) return;
  cues.push({ start: now(), text: LINES[i].show, line: i });
  shownAt = now();
  need = DUR[i] + 0.55;
}
/** show narration line i as the caption (its voice starts at the same moment in the final video) */
async function say(i, top = false) {
  await settle();
  open(i);
  await page.evaluate(([t, tp]) => window.__caption(t, tp), [LINES[i].show, top]);
}
async function clearCaption() {
  await settle();
  open(null);
  await page.evaluate(() => window.__caption(''));
}
async function moveCaption(top) {
  const last = cues[cues.length - 1];
  await page.evaluate(([t, tp]) => window.__caption(t, tp), [last.text, top]);
}
async function card(html, i = null) {
  await settle();
  open(i);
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
await pause(400);

await card('<h1>Saathi</h1><p>How to report a UPI or fake bank-call fraud in the golden hour</p><small>Free · 11 Indian languages · works offline</small>', 0);
await settle();
await card('');
await pause(500);

await say(1);
await pause(1500);

await say(2);
await clickOn(page.getByTestId('lang-hi'));
await pause(2400);
await clickOn(page.getByTestId('lang-en'));

await say(3);
await speak(STORY);
await page.locator('[data-testid="assist-reply"]').first().waitFor({ timeout: 30_000 });
await pause(1200);

await say(4);
await smoothScroll(420);
await pause(2500);
await smoothScroll(420);

await say(5);
await clickOn(page.getByTestId('assist-prepare').last());
await page.locator('[data-key="q.fraudsterId"]').waitFor({ timeout: 30_000 });

await say(6);
await pointAt(page.getByTestId('field-amount'));

await say(7);
await page.locator('[data-key="q.fraudsterId"]').evaluate((el) => el.scrollIntoView({ block: 'center' }));
await pause(1200);
await speak(NUMBER);
await page.getByTestId('sms-input').waitFor({ timeout: 30_000 });
await pause(1200);

await say(8);
await clickOn(page.getByTestId('sms-input'));
await page.getByTestId('sms-input').pressSequentially(SMS, { delay: 6 });
await pause(500);
await clickOn(page.getByTestId('sms-submit'));
await page.getByTestId('prepare-button').waitFor({ timeout: 30_000 });
await pause(1500);

await say(9);
await pointAt(page.getByTestId('prepare-button'));
await settle();
await clickOn(page.getByTestId('prepare-button'));
await page.getByTestId('result-screen').waitFor({ timeout: 30_000 });
await page.evaluate(() => window.scrollTo({ top: 0 }));
await pause(500);

await say(10);
await pointAt(page.getByTestId('golden-timer'));

await say(11);
await pointAt(page.getByTestId('call-1930'));

await say(12);
await pointAt(page.getByTestId('call-script'));
await settle();
await clickOn(page.getByTestId('open-coach'));

await say(13, true);
for (let i = 0; i < 3; i++) {
  await pause(1700);
  await clickOn(page.getByTestId('coach-next'));
}
await settle();
await clickOn(page.getByTestId('coach-close'));
await clearCaption();
await pause(500);

await say(14);
await clickOn(page.getByTestId('share-family'));

await say(15);
await page.locator('#sec-complaint').scrollIntoViewIfNeeded();
await pause(Math.max(2500, (DUR[15] * 1000) / 2));
await page.locator('#sec-letter').scrollIntoViewIfNeeded();

await say(16);
await clickOn(page.getByTestId('ack-input'));
await page.getByTestId('ack-input').pressSequentially('31211230012345', { delay: 60 });
await clickOn(page.getByTestId('ack-save'));

await say(17);
await clickOn(page.getByTestId('back-to-chat'));
await pause(600);
const input = page.getByTestId('text-input');
if (!(await input.isVisible())) await clickOn(page.getByTestId('type-toggle'));
await clickOn(input);
const before = await page.locator('[data-testid="assist-reply"]').count();
await input.pressSequentially('They also asked for my OTP 482913', { delay: 45 });
await clickOn(page.getByTestId('text-send'));
await page.waitForFunction((n) => document.querySelectorAll('[data-testid="assist-reply"]').length > n, before, { timeout: 30_000 });
await moveCaption(true);
await page.locator('[data-testid="assist-reply"]').last().evaluate((el) => el.scrollIntoView({ block: 'start' }));
await page.mouse.wheel(0, -160);
await pause(3000);

await say(18);
const nav = page.getByTestId('site-header').getByRole('navigation');
await clickOn(nav.getByRole('link', { name: 'The problem' }));
await pause(1600);
await smoothScroll(500);
await pause(900);
await clickOn(nav.getByRole('link', { name: 'Who it’s for' }));
await pause(2000);
await clickOn(nav.getByRole('link', { name: 'Try the demo' }));
await pause(1500);
await clearCaption();

await card(
  '<h1>Saathi</h1><p>We prepare the complaint so the 1930 call succeeds the first time.</p><small>Real reporting: 1930 · cybercrime.gov.in</small><p style="font-size:24px;color:#a8a29e">golden-hour-fraud-saathi.vercel.app</p>',
  19,
);
await settle();
await pause(1200);
const end = now();
const lastCue = cues[cues.length - 1];
if (lastCue && lastCue.end === undefined) lastCue.end = end;
fs.writeFileSync(path.join(OUT, 'cues.json'), JSON.stringify({ duration: end, cues }, null, 1));
await cdp.send('Page.stopScreencast');
await pause(300);
await browser.close();

// ---------------------------------------------------------------- frames for the renderer
// video time 0 is the first captured frame; captions and voice are shifted by the same amount.
// scripts/media/howto-mux.mjs encodes these 1080p frames (straight from Chrome) with the voice-over.
const first = frames[0][0];
const shift = first - t0;
fs.writeFileSync(path.join(OUT, 'cues.json'), JSON.stringify({ duration: end - shift, cues: cues.map((c) => ({ ...c, start: c.start - shift, end: (c.end ?? end) - shift })) }, null, 1));
fs.writeFileSync(path.join(FRAMES, 'frames.json'), JSON.stringify(frames.map(([t, f]) => [+(t - first).toFixed(4), path.basename(f)])));

// ---------------------------------------------------------------- subtitles
const ts = (s) => {
  const ms = Math.max(0, Math.round(s * 1000));
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
fs.writeFileSync(
  path.join(OUT, 'saathi-how-to-use.srt'),
  cues.map((c, i) => `${i + 1}\n${ts(c.start - shift)} --> ${ts((c.end ?? end) - shift)}\n${c.text}\n`).join('\n'),
);
// WebVTT for the site's <video> captions, and copies the site serves
fs.writeFileSync(
  path.join(OUT, 'saathi-how-to-use.vtt'),
  'WEBVTT\n\n' + cues.map((c) => `${ts(c.start - shift).replace(',', '.')} --> ${ts((c.end ?? end) - shift).replace(',', '.')}\n${c.text}\n`).join('\n'),
);
fs.copyFileSync(path.join(OUT, 'saathi-how-to-use.vtt'), path.resolve('public/saathi-how-to-use.vtt'));
console.log(`captured ${frames.length} frames (${(end - shift).toFixed(1)} s) to docs/video/.frames, wrote .srt / .vtt / cues.json (${cues.length} captions); next: node scripts/media/howto-mux.mjs`);
