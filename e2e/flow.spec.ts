import { expect, test, type Page } from '@playwright/test';

/**
 * Real microphones can't be automated, so we install a fake SpeechRecognition that "hears"
 * whatever the test puts in window.__fakeSpeech. This drives the exact same pipeline as voice.
 */
async function installFakeSpeech(page: Page, mode: 'ok' | 'deny' = 'ok') {
  await page.addInitScript((m) => {
    const w = window as unknown as Record<string, unknown>;
    w.__fakeSpeech = { transcript: '', mode: m };
    class FakeRecognition {
      lang = '';
      continuous = false;
      interimResults = false;
      maxAlternatives = 1;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: { error: string }) => void) | null = null;
      onend: (() => void) | null = null;
      heard = false;
      start() {
        const cfg = w.__fakeSpeech as { transcript: string; mode: string };
        (w as { __lastLang?: string }).__lastLang = this.lang;
        // like Android Chrome: hear the story once, end by itself; the app restarts it and
        // the restarted session hears nothing more until the app stops it after the quiet
        if (this.heard) return;
        this.heard = true;
        setTimeout(() => {
          if (cfg.mode === 'deny') {
            this.onerror?.({ error: 'not-allowed' });
            this.onend?.();
            return;
          }
          const result = { 0: { transcript: cfg.transcript }, isFinal: true, length: 1 };
          this.onresult?.({ resultIndex: 0, results: { 0: result, length: 1 } });
          setTimeout(() => this.onend?.(), 30);
        }, 150);
      }
      stop() {
        this.onend?.();
      }
      abort() {}
    }
    w.SpeechRecognition = FakeRecognition;
    w.webkitSpeechRecognition = FakeRecognition;
    // keep tests silent
    if ('speechSynthesis' in window) {
      window.speechSynthesis.speak = () => undefined;
    }
  }, mode);
}

async function speakInto(page: Page, text: string) {
  await page.evaluate((t) => {
    (window as unknown as { __fakeSpeech: { transcript: string } }).__fakeSpeech.transcript = t;
  }, text);
  await page.getByTestId('mic-button').click();
}

async function typeInto(page: Page, text: string) {
  const input = page.getByTestId('text-input');
  if (!(await input.isVisible())) await page.getByTestId('type-toggle').click();
  await input.fill(text);
  await page.getByTestId('text-send').click();
}

const HINDI_STORY = 'Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye.';
const SBI_SMS =
  'Dear UPI user A/C X4821 debited by 24999.00 on date 27Nov26 trf to RAKESH SHARMA Refno 633112345678. If not u? call 1800111109. -SBI';

test.beforeEach(async ({ page }) => {
  await installFakeSpeech(page);
});

test('home loads with no API key: trust banner, privacy, AI fallback notice, call link', async ({ page }) => {
  await page.goto('/?tool=complaint');
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.getByTestId('trust-banner')).toContainText('1930');
  await expect(page.getByTestId('privacy-note')).toBeVisible();
  await expect(page.getByTestId('ai-status')).toHaveCount(0); // no key: nothing about AI is shown
  await expect(page.getByTestId('home-call-1930')).toHaveAttribute('href', 'tel:1930');
  await expect(page.getByTestId('mic-button')).toBeVisible();
});

test('full voice flow in Hindi: story -> one question -> SMS -> result', async ({ page }) => {
  await page.goto('/?tool=complaint');
  await page.getByTestId('lang-hi').click();
  await speakInto(page, HINDI_STORY);
  await expect(page.getByTestId('field-amount')).toHaveAttribute('data-status', 'collected');
  await expect(page.getByTestId('field-amount')).toContainText('₹24,999');
  await expect(page.getByTestId('field-bank')).toContainText('SBI');
  await expect(page.getByTestId('field-time')).toHaveAttribute('data-status', 'collected');
  await expect(page.getByTestId('field-fraudType')).toHaveAttribute('data-status', 'collected');
  await expect(page.locator('[data-key="q.fraudsterId"]')).toHaveCount(1);
  expect(await page.evaluate(() => (window as unknown as { __lastLang: string }).__lastLang)).toBe('hi-IN');

  await speakInto(page, 'Jis number se call aaya wo 98765 43210 tha');
  await expect(page.getByTestId('field-fraudsterId')).toContainText('98765 43210');
  await page.getByTestId('sms-input').fill(SBI_SMS);
  await page.getByTestId('sms-submit').click();
  await expect(page.getByTestId('field-utr')).toContainText('633112345678');
  await page.getByTestId('prepare-button').click();

  await expect(page.getByTestId('result-screen')).toBeVisible();
  await expect(page.getByTestId('official-note')).toBeVisible();
  await expect(page.getByTestId('call-1930')).toHaveAttribute('href', 'tel:1930');
  await expect(page.getByTestId('open-portal')).toHaveAttribute('href', 'https://cybercrime.gov.in/');
  await expect(page.getByTestId('open-portal')).toHaveAttribute('target', '_blank');
  await expect(page.getByTestId('call-script')).toContainText('6331 1234 5678');
  await expect(page.getByTestId('call-script')).toContainText('नमस्ते');
  await expect(page.getByTestId('complaint-text')).toContainText('State Bank of India (A/c ending 4821)', { useInnerText: false });
});

for (const lang of ['hi', 'te', 'kn'] as const) {
  test(`"Try a sample" completes the whole flow in ${lang}`, async ({ page }) => {
    await page.goto('/?tool=complaint&fast=1');
    await page.getByTestId(`lang-${lang}`).click();
    const start = Date.now();
    await page.getByTestId('sample-button').click();
    await expect(page.getByTestId('result-screen')).toBeVisible({ timeout: 30_000 });
    expect(Date.now() - start).toBeLessThan(30_000);
    await expect(page.getByTestId('complaint-text')).toContainText(/UTR \/ RRN\): \d{12}/, { useInnerText: false });
    await expect(page.getByTestId('row-amount')).toContainText('₹');
  });
}

test('sample at normal speed takes about 30 seconds or less', async ({ page }) => {
  test.slow();
  await page.goto('/?tool=complaint&mute=1&sample=hi');
  const start = Date.now();
  await expect(page.getByTestId('result-screen')).toBeVisible({ timeout: 45_000 });
  const secs = (Date.now() - start) / 1000;
  expect(secs).toBeLessThan(35);
});

test('typing flow with skipped fields shows "Not given" and amber skips', async ({ page }) => {
  await page.goto('/?tool=complaint&demo=1');
  await page.getByTestId('lang-en').click();
  await typeInto(page, 'I lost money');
  await expect(page.locator('[data-key="q.amount"]')).toBeVisible();
  // required field cannot be skipped
  await typeInto(page, '5000');
  await expect(page.getByTestId('field-amount')).toContainText('₹5,000');
  await page.getByTestId('chip-bank-HDFC').click();
  await page.getByTestId('chip-chip.justNow').click();
  await page.getByTestId('chip-ft-qr_scam').click();
  await page.getByTestId('skip-button').click();
  await expect(page.getByTestId('field-fraudsterId')).toHaveAttribute('data-status', 'skipped');
  await page.getByTestId('skip-button').click();
  await expect(page.getByTestId('field-utr')).toHaveAttribute('data-status', 'skipped');
  // what was understood is shown right where the person is asked to check it
  await expect(page.getByTestId('review-amount')).toContainText('₹5,000');
  await expect(page.getByTestId('review-utr')).toContainText('Not given');
  // once the checklist has scrolled away, the header shows the progress and jumps back to it
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.getByTestId('progress-strip')).toBeVisible();
  await expect(page.getByTestId('progress-strip')).toHaveAttribute('aria-label', /4 of 6/);
  await page.getByTestId('progress-strip').click();
  await expect(page.getByTestId('checklist')).toBeInViewport();
  await expect(page.getByTestId('progress-strip')).toHaveCount(0);
  await page.getByTestId('prepare-button').click();
  await expect(page.getByTestId('row-utr')).toContainText('Not given');
  await expect(page.getByTestId('complaint-text')).toContainText('QR code scam', { useInnerText: false });
});

test('correction: "no, it was 25,000" updates the amount', async ({ page }) => {
  await page.goto('/?tool=complaint&demo=1');
  await page.getByTestId('lang-en').click();
  await typeInto(page, HINDI_STORY);
  await expect(page.getByTestId('field-amount')).toContainText('₹24,999');
  await typeInto(page, 'no, it was 25,000');
  await expect(page.getByTestId('field-amount')).toContainText('₹25,000');
});

test('copy buttons put the complaint, script and letter on the clipboard', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/?tool=complaint&fast=1');
  await page.getByTestId('lang-hi').click();
  await page.getByTestId('sample-button').click();
  await expect(page.getByTestId('result-screen')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('copy-complaint').click();
  await expect(page.getByTestId('copy-complaint')).toHaveAttribute('data-copied', 'true');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('COMPLAINT: ONLINE FINANCIAL FRAUD');
  await page.getByTestId('copy-script').click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('6331 1234 5678');
  await page.getByTestId('copy-letter').click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('The Branch Manager');
  await page.getByTestId('sticky-copy').click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('COMPLAINT');
});

test('acknowledgement number and checklist persist after reload', async ({ page }) => {
  await page.goto('/?tool=complaint&fast=1');
  await page.getByTestId('lang-en').click();
  await page.getByTestId('sample-button').click();
  await expect(page.getByTestId('result-screen')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('ack-input').fill('31211230012345');
  await page.getByTestId('ack-save').click();
  await expect(page.getByTestId('ack-saved')).toContainText('31211230012345');
  await page.getByTestId('step-0').check();
  await expect(page.getByTestId('letter-text')).toContainText('31211230012345', { useInnerText: false });
  await page.reload();
  await expect(page.getByTestId('result-screen')).toBeVisible();
  await expect(page.getByTestId('ack-saved')).toContainText('31211230012345');
  await expect(page.getByTestId('step-0')).toBeChecked();
  // starting over asks first, then forgets this complaint's ack number and ticks
  // an in-app sheet, not the browser's popup: Cancel and Escape keep everything
  await page.getByTestId('start-over').click();
  const sheet = page.getByTestId('confirm-dialog');
  await expect(sheet).toBeVisible();
  await expect(page.getByTestId('confirm-dialog-cancel')).toBeFocused();
  await page.getByTestId('confirm-dialog-cancel').click();
  await expect(sheet).toBeHidden();
  await expect(page.getByTestId('result-screen')).toBeVisible();
  await page.getByTestId('start-over').click();
  await expect(sheet).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(page.getByTestId('ack-saved')).toContainText('31211230012345');
  await page.getByTestId('start-over').click();
  await page.getByTestId('confirm-dialog-confirm').click();
  await expect(page.getByTestId('home')).toBeVisible();
  await page.getByTestId('sample-button').click();
  await expect(page.getByTestId('result-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('ack-saved')).toHaveCount(0);
  await expect(page.getByTestId('step-0')).not.toBeChecked();
  await expect(page.getByTestId('letter-text')).not.toContainText('31211230012345', { useInnerText: false });
});

test('a reload in the middle of "Try a sample" starts fresh, not a half-finished demo', async ({ page }) => {
  await page.goto('/?tool=complaint&mute=1');
  await page.getByTestId('lang-hi').click();
  await page.getByTestId('sample-button').click();
  await expect(page.getByTestId('chat')).toBeVisible();
  await expect(page.getByTestId('field-amount')).toHaveAttribute('data-status', 'collected', { timeout: 15_000 });
  await page.reload();
  await expect(page.getByTestId('home')).toBeVisible();
});

test('a conversation in progress survives a reload', async ({ page }) => {
  await page.goto('/?tool=complaint&demo=1');
  await page.getByTestId('lang-en').click();
  await typeInto(page, HINDI_STORY);
  await expect(page.getByTestId('field-amount')).toContainText('₹24,999');
  await page.reload();
  await expect(page.getByTestId('chat')).toBeVisible();
  await expect(page.getByTestId('field-amount')).toContainText('₹24,999');
  await expect(page.locator('[data-key="q.fraudsterId"]')).toHaveCount(1);
});

test('edit a field on the result screen', async ({ page }) => {
  await page.goto('/?tool=complaint&fast=1');
  await page.getByTestId('lang-en').click();
  await page.getByTestId('sample-button').click();
  await expect(page.getByTestId('result-screen')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('edit-btn-amount').click();
  await page.getByTestId('edit-amount').fill('30 thousand');
  await page.getByTestId('save-amount').click();
  await expect(page.getByTestId('row-amount')).toContainText('₹30,000');
  await expect(page.getByTestId('complaint-text')).toContainText('₹30,000', { useInnerText: false });
});

test('OTPs are hidden in the chat and a warning is shown', async ({ page }) => {
  await page.goto('/?tool=complaint&demo=1');
  await typeInto(page, 'OTP 482913 bataya, SBI se 24,999 kat gaye abhi');
  await expect(page.getByTestId('bubble-user').first()).toContainText('••••••');
  await expect(page.getByTestId('messages')).not.toContainText('482913');
  await expect(page.locator('[data-key="a.masked"]')).toBeVisible();
});

test('mic permission denied falls back to typing with a kind message', async ({ page }) => {
  await installFakeSpeech(page, 'deny');
  await page.goto('/?tool=complaint');
  await page.getByTestId('mic-button').click();
  await expect(page.getByTestId('mic-error')).toBeVisible();
  await expect(page.getByTestId('text-input')).toBeVisible();
  await typeInto(page, HINDI_STORY);
  await expect(page.getByTestId('field-amount')).toContainText('₹24,999');
});

test('after a mic denial the mic stays available to try again', async ({ page }) => {
  await installFakeSpeech(page, 'deny');
  await page.goto('/?tool=complaint');
  await page.getByTestId('mic-button').click();
  await expect(page.getByTestId('mic-error')).toBeVisible();
  // the person allows the mic in the browser, then taps it again
  await page.evaluate(() => {
    (window as unknown as { __fakeSpeech: { mode: string; transcript: string } }).__fakeSpeech = { mode: 'ok', transcript: 'Abhi SBI se call aaya, 24,999 kat gaye' };
  });
  await page.getByTestId('mic-button').click();
  await expect(page.getByTestId('field-amount')).toContainText('₹24,999');
});

test('the SMS step shows one input, and a credit SMS is explained, not used', async ({ page }) => {
  await page.goto('/?tool=complaint&demo=1');
  await page.getByTestId('lang-en').click();
  await typeInto(page, HINDI_STORY);
  await expect(page.locator('[data-key="q.fraudsterId"]')).toBeVisible();
  await typeInto(page, '9876543210');
  await expect(page.getByTestId('sms-input')).toBeVisible();
  await expect(page.getByTestId('text-input')).toHaveCount(0);
  await page.getByTestId('sms-input').fill('Rs.5000.00 credited to HDFC Bank A/c XX1234 from VPA fraud@ybl (UPI 412345678901)');
  await page.getByTestId('sms-submit').click();
  await expect(page.locator('[data-key="a.creditSms"]')).toBeVisible();
  await expect(page.getByTestId('field-utr')).toHaveAttribute('data-status', 'missing');
});

test('result screen: add a UPI ID next to a phone, and edit errors say what is wrong', async ({ page }) => {
  await page.goto('/?tool=complaint&fast=1');
  await page.getByTestId('lang-en').click();
  await page.getByTestId('sample-button').click();
  await expect(page.getByTestId('result-screen')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('edit-btn-fraudsterUpi').click();
  await page.getByTestId('edit-fraudsterUpi').fill('cheat@ybl');
  await page.getByTestId('save-fraudsterUpi').click();
  await expect(page.getByTestId('row-fraudsterUpi')).toContainText('cheat@ybl');
  await page.getByTestId('edit-btn-amount').click();
  await page.getByTestId('edit-amount').fill('');
  await page.getByTestId('save-amount').click();
  await expect(page.getByTestId('edit-error')).toContainText('needed');
  await page.getByTestId('edit-amount').fill('482913 OTP');
  await page.getByTestId('save-amount').click();
  await expect(page.getByTestId('edit-error')).toContainText('OTP');
});

test('browser without speech recognition shows the typing box straight away', async ({ page }) => {
  await page.goto('/?tool=complaint&nomic=1');
  await expect(page.getByTestId('mic-error')).toBeVisible();
  await expect(page.getByTestId('text-input')).toBeVisible();
  await expect(page.getByTestId('mic-button')).toHaveCount(0);
});

test('language switch is instant and persisted', async ({ page }) => {
  await page.goto('/?tool=complaint');
  // the voice card's title; the page headline (h1) states the problem
  const card = page.getByTestId('hero').locator('h2');
  await page.getByTestId('lang-te').click();
  await expect(card).toHaveText('ఏం జరిగిందో చెప్పండి');
  await expect(page.locator('h1')).toHaveText('మోసంలో డబ్బు పోయిందా? గోల్డెన్ అవర్‌లో ఫిర్యాదు చేయండి.');
  await expect(page.locator('html')).toHaveAttribute('lang', 'te');
  await page.reload();
  await expect(card).toHaveText('ఏం జరిగిందో చెప్పండి');
  await page.getByTestId('lang-kn').click();
  await expect(card).toHaveText('ಏನಾಯಿತು ಎಂದು ಹೇಳಿ');
});
