import { expect, test, type Page } from '@playwright/test';

/**
 * Call companion: a fake recognizer stands in for the officer on speaker. Each start() hears the
 * next line of `__officer`, so the companion's listen-again loop walks through a whole call.
 */
async function withOfficer(page: Page, lines: string[]) {
  await page.addInitScript((said: string[]) => {
    const w = window as unknown as Record<string, unknown>;
    w.__officer = [...said];
    class Officer {
      lang = '';
      continuous = false;
      interimResults = false;
      maxAlternatives = 1;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: { error: string }) => void) | null = null;
      onend: (() => void) | null = null;
      heard = false;
      start() {
        const queue = w.__officer as string[];
        if (this.heard || !queue.length) return;
        this.heard = true;
        const line = queue.shift()!;
        setTimeout(() => this.onresult?.({ resultIndex: 0, results: { 0: { 0: { transcript: line }, isFinal: true, length: 1 }, length: 1 } }), 300);
      }
      stop() {
        this.onend?.();
      }
      abort() {}
    }
    w.SpeechRecognition = Officer;
    w.webkitSpeechRecognition = Officer;
    if ('speechSynthesis' in window) window.speechSynthesis.speak = () => undefined;
  }, lines);
}

async function toResult(page: Page, lang = 'hi') {
  await page.goto('/?tool=complaint&fast=1');
  await page.getByTestId(`lang-${lang}`).click();
  await page.getByTestId('sample-button').click();
  await expect(page.getByTestId('result-screen')).toBeVisible({ timeout: 30_000 });
}

test('call companion: hears the officer ask for the UTR and shows it, then the amount', async ({ page }) => {
  await withOfficer(page, ['UTR number batayiye', 'kitne paise kate the']);
  await toResult(page);
  await page.getByTestId('open-companion').click();
  const dialog = page.getByTestId('call-companion');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByTestId('companion-close')).toBeFocused();
  const answer = dialog.getByTestId('companion-answer').first();
  await expect(answer).toHaveAttribute('data-topic', 'utr');
  await expect(answer.getByTestId('companion-value')).toHaveText('6331 1234 5678');
  // the next question replaces it
  await expect(dialog.getByTestId('companion-answer').first()).toHaveAttribute('data-topic', 'amount', { timeout: 10_000 });
  await expect(dialog.getByTestId('companion-value').first()).toHaveText('₹24,999');
  await expect(dialog.getByTestId('companion-call')).toHaveAttribute('href', 'tel:1930');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('call companion: an OTP request gets a warning, never a value', async ({ page }) => {
  await withOfficer(page, ['sir please tell the OTP you received']);
  await toResult(page, 'en');
  await page.getByTestId('open-companion').click();
  await expect(page.getByTestId('companion-warning')).toBeVisible();
  await expect(page.getByTestId('companion-value')).toHaveCount(0);
});

test('call companion: without a mic, the tiles still answer', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    w.SpeechRecognition = undefined;
    w.webkitSpeechRecognition = undefined;
  });
  await toResult(page, 'te');
  await page.getByTestId('open-companion').click();
  await expect(page.getByTestId('companion-status')).toHaveAttribute('data-mic', 'off');
  await page.getByTestId('companion-tile-fraudsterPhone').click();
  await expect(page.getByTestId('companion-answer')).toHaveAttribute('data-topic', 'fraudsterPhone');
  await page.getByTestId('companion-tile-bank').click();
  await expect(page.getByTestId('companion-value')).toContainText('HDFC Bank'); // the Telugu sample's bank
});

test('send kit: portal fields in order with the UTR, a ready bank email, no OTP anywhere', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await toResult(page, 'hi');
  const kit = page.getByTestId('send-kit');
  await expect(kit).toBeVisible();
  const fields = kit.getByTestId('portal-fields');
  await expect(fields).toContainText('Online Financial Fraud');
  await expect(fields).toContainText('633112345678');
  await expect(fields).toContainText('24999');
  await kit.getByTestId('portal-copy-all').click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('Transaction ID / UTR Number: 633112345678');
  // an OTP value never travels (the sample story mentions the word OTP, never digits)
  expect(copied).not.toMatch(/OTP\s*(?:is|:|-)?\s*\d{4,8}\b/i);
  const mail = await kit.getByTestId('bank-email').getAttribute('href');
  expect(mail).toMatch(/^mailto:\?subject=/);
  expect(decodeURIComponent(mail!)).toContain('The Branch Manager');
});

test('call guide opens from the home screen and from the chat, with details the chat already heard', async ({ page }) => {
  await withOfficer(page, ['amount kitna tha', 'kitne paise kate the']);
  await page.goto('/?demo=1&mute=1');
  // home: no story yet, the guide still opens and offers the call
  await page.getByTestId('top-call-guide').click();
  const dialog = page.getByTestId('call-companion');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByTestId('companion-call')).toHaveAttribute('href', 'tel:1930');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  // chat: the story is told, then the guide shows the amount from it
  await page.evaluate((t) => (window as unknown as { __saathi: { ask: (s: string) => void } }).__saathi.ask(t), 'Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye.');
  await expect(page.getByTestId('assist-reply').first()).toBeVisible();
  await page.getByTestId('top-call-guide').click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByTestId('companion-value').first()).toHaveText('₹24,999', { timeout: 10_000 });
});

/** a voice that "finishes" at once and records what Saathi said */
async function withVoice(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __said: string[] };
    w.__said = [];
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices = () => [];
      window.speechSynthesis.speak = (u: SpeechSynthesisUtterance) => {
        w.__said.push(u.text);
        setTimeout(() => u.onend?.(new Event('end') as SpeechSynthesisEvent), 50);
      };
    }
  });
}
const said = (page: Page) => page.evaluate(() => (window as unknown as { __said: string[] }).__said.join(' | '));

test('ask Saathi: no practice demo; a new detail is remembered, then a general question is answered aloud', async ({ page }) => {
  await withOfficer(page, ['my bank is Canara Bank', 'which bank', 'what should I do now']);
  await withVoice(page);
  await page.goto('/?demo=1&mute=1');
  await page.getByTestId('lang-select').selectOption('en');
  await page.getByTestId('top-call-guide').click();
  const dialog = page.getByTestId('call-companion');
  await expect(dialog.getByRole('heading', { name: 'Ask Saathi' })).toBeVisible();
  await expect(dialog.getByText(/practice/i)).toHaveCount(0);
  // "my bank is Canara Bank": noted and confirmed aloud
  await expect(dialog.getByTestId('companion-noted')).toBeVisible();
  await expect(dialog.getByTestId('companion-value').first()).toContainText('Canara');
  // "which bank": answered from what was just said
  // "what should I do now": the offline assistant answers, on screen and aloud
  await expect(dialog.getByTestId('companion-reply')).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => said(page)).toMatch(/Noted\. Bank: Canara/);
  await expect.poll(() => said(page)).toMatch(/Bank: Canara[^|]*\|[^|]*Bank: Canara/);
  await expect(page.getByTestId('companion-status')).toHaveAttribute('data-mic', 'on');
});

test('ask Saathi: a detail it does not have yet asks to be told, not to send an SMS', async ({ page }) => {
  await withOfficer(page, ['UTR number kya hai']);
  await withVoice(page);
  await page.goto('/?demo=1&mute=1');
  await page.getByTestId('lang-select').selectOption('en');
  await page.getByTestId('top-call-guide').click();
  await expect(page.getByTestId('companion-missing')).toContainText('Tell me');
  await expect.poll(() => said(page)).toMatch(/I don't have this yet/);
});

test('call companion: answers the officer out loud, then listens again', async ({ page }) => {
  await withOfficer(page, ['Please tell me the UTR number']);
  await page.addInitScript(() => {
    const w = window as unknown as { __said: string[] };
    w.__said = [];
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices = () => [];
      window.speechSynthesis.speak = (u: SpeechSynthesisUtterance) => {
        w.__said.push(u.text);
        setTimeout(() => u.onend?.(new Event('end') as SpeechSynthesisEvent), 50);
      };
    }
  });
  await toResult(page, 'en');
  await page.getByTestId('open-companion').click();
  await expect(page.getByTestId('companion-answer').first()).toHaveAttribute('data-topic', 'utr');
  await page.waitForFunction(() => (window as unknown as { __said: string[] }).__said.some((s) => s.includes('UTR')), undefined, { timeout: 10_000 });
  await expect(page.getByTestId('companion-status')).toHaveAttribute('data-mic', 'on');
});
