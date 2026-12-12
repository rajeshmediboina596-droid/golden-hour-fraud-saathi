import { expect, test, type Page } from '@playwright/test';

/**
 * The open-ended assistant (default screen), offline mode: no API key on the test server.
 * Typing goes through the same pipeline as the mic.
 */
async function ask(page: Page, text: string) {
  const input = page.getByTestId('text-input');
  if (!(await input.isVisible())) await page.getByTestId('type-toggle').click();
  await input.fill(text);
  await page.getByTestId('text-send').click();
}

const lastReply = (page: Page) => page.getByTestId('assist-reply').last();

const PROBLEMS: { name: string; text: string; playbook: string; expectText: RegExp }[] = [
  { name: 'phone stolen', text: 'my phone was stolen in the bus, it had google pay', playbook: 'phone_lost', expectText: /block the SIM/ },
  { name: 'WhatsApp hacked (typo)', text: 'my whatsap got hackd, friends are getting messages', playbook: 'whatsapp_hacked', expectText: /Two-step verification/ },
  { name: 'sextortion', text: 'someone recorded a nude video call and is blackmailing me', playbook: 'sextortion', expectText: /stopncii\.org/ },
  { name: 'loan-app harassment', text: 'loan app people are abusing me and calling my contacts', playbook: 'loan_app_harassment', expectText: /RBI-registered/ },
  { name: 'digital arrest', text: 'they said my parcel has drugs and CBI will arrest me on video call', playbook: 'digital_arrest', expectText: /never arrest/ },
  { name: 'remote access app', text: 'customer care made me install anydesk and money went', playbook: 'remote_access', expectText: /uninstall AnyDesk/i },
];

test.describe('assistant answers each problem differently', () => {
  for (const p of PROBLEMS) {
    test(p.name, async ({ page }) => {
      await page.goto('/?mute=1&fast=1');
      await page.getByTestId('lang-select').selectOption('en');
      await expect(page.getByTestId('mode-badge')).toHaveAttribute('data-mode', 'offline');
      await expect(page.getByTestId('key-not-set')).toBeVisible();
      await ask(page, p.text);
      const reply = lastReply(page);
      await expect(reply).toBeVisible();
      await expect(reply).toHaveAttribute('data-playbooks', new RegExp(p.playbook));
      await expect(reply.getByTestId('assist-steps')).toContainText(p.expectText);
      await expect(reply.getByTestId('assist-verify')).toBeVisible();
      await expect(reply).toContainText('You said:');
    });
  }

  test('six problems give six different replies', async ({ page }) => {
    await page.goto('/?mute=1&fast=1');
    await page.getByTestId('lang-select').selectOption('en');
    const texts: string[] = [];
    for (const p of PROBLEMS) {
      await ask(page, p.text);
      await expect(page.getByTestId('assist-reply')).toHaveCount(texts.length + 1);
      texts.push((await lastReply(page).innerText()).trim());
    }
    expect(new Set(texts).size).toBe(PROBLEMS.length);
  });
});

test('unknown message gets triage: reflection, a targeted question, safe steps', async ({ page }) => {
  await page.goto('/?mute=1&fast=1');
  await page.getByTestId('lang-select').selectOption('en');
  await ask(page, 'hmm what do I do now');
  const r = lastReply(page);
  await expect(r).toHaveAttribute('data-playbooks', '');
  await expect(r).toContainText('hmm what do I do now');
  await expect(r.getByTestId('assist-question')).toBeVisible();
  await expect(r.getByTestId('assist-steps')).toBeVisible();
  // asking again never repeats the same reply
  await ask(page, 'hmm what do I do now');
  await expect(page.getByTestId('assist-reply')).toHaveCount(2);
  const [a, b] = await page.getByTestId('assist-reply').allInnerTexts();
  expect(a).not.toBe(b);
});

test('money problem offers the complaint tool, which opens pre-filled', async ({ page }) => {
  await page.goto('/?mute=1&fast=1');
  await ask(page, 'Abhi SBI ke naam se call aaya, OTP 482913 bataya, khate se 24,999 kat gaye.');
  const r = lastReply(page);
  await expect(r).toContainText('24,999');
  await expect(r).not.toContainText('482913');
  await r.getByTestId('assist-prepare').click();
  await expect(page.getByTestId('chat')).toBeVisible();
  await expect(page.getByTestId('field-amount')).toHaveAttribute('data-status', 'collected');
  await expect(page.getByTestId('field-bank')).toHaveAttribute('data-status', 'collected');
  // and the person can go back to the conversation
  await page.getByTestId('back-to-chat').click();
  await expect(page.getByTestId('assist-chat')).toBeVisible();
});

test('threats escalate to 112 first', async ({ page }) => {
  await page.goto('/?mute=1&fast=1');
  await page.getByTestId('lang-select').selectOption('en');
  await ask(page, 'he is threatening to kill me if I do not pay');
  await expect(lastReply(page).getByTestId('assist-steps').locator('li').first()).toContainText('112');
});

test('replies in Telugu when the person writes Telugu', async ({ page }) => {
  await page.goto('/?mute=1&fast=1');
  await page.getByTestId('lang-select').selectOption('en');
  await ask(page, 'నా వాట్సాప్ హ్యాక్ అయింది');
  await expect(lastReply(page)).toHaveAttribute('lang', 'te');
  await expect(lastReply(page)).toContainText('మీరు చెప్పింది');
});

test('the conversation survives a reload', async ({ page }) => {
  await page.goto('/?mute=1&fast=1');
  await ask(page, 'my gmail is hacked');
  await expect(page.getByTestId('assist-reply')).toHaveCount(1);
  await page.reload();
  await expect(page.getByTestId('assist-reply')).toHaveCount(1);
});

test('AI mode: streams the server reply, shows the AI badge, falls back offline on error', async ({ page }) => {
  await page.route('**/api/health', (r) => r.fulfill({ json: { ok: true, aiAvailable: true, aiProvider: 'sarvam', sttAvailable: false, ttsAvailable: false, translateAvailable: false } }));
  let calls = 0;
  let sent: { messages: { text: string }[] } | undefined;
  await page.route('**/api/assist', async (r) => {
    calls++;
    sent = r.request().postDataJSON();
    if (calls === 1) {
      const body = ['Please call 1930 now. ', 'Block your SBI UPI from the bank app. ', 'When did it happen?'].map((d) => `data: ${JSON.stringify({ delta: d })}\n\n`).join('') + `data: ${JSON.stringify({ done: true })}\n\n`;
      await r.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream' }, body });
    } else {
      await r.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream' }, body: `data: ${JSON.stringify({ error: 'down' })}\n\n` });
    }
  });
  await page.goto('/?mute=1&fast=1');
  await expect(page.getByTestId('mode-badge')).toHaveAttribute('data-mode', 'ai');
  await ask(page, 'SBI se 5000 kat gaye, OTP 482913 bataya');
  await expect(lastReply(page)).toHaveAttribute('data-source', 'ai');
  await expect(lastReply(page)).toContainText('Please call 1930 now.');
  expect(JSON.stringify(sent)).not.toContain('482913');
  await ask(page, 'my phone was stolen');
  await expect(page.getByTestId('assist-reply')).toHaveCount(2);
  await expect(lastReply(page)).toHaveAttribute('data-source', 'offline');
});

test('theme: follows the phone by default, dark/light choice applies and persists', async ({ browser }) => {
  const ctx = await browser.newContext({ colorScheme: 'dark' });
  const page = await ctx.newPage();
  await page.goto('/?mute=1&fast=1');
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.getByTestId('theme-light').click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await expect(page.getByTestId('theme-light')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await page.getByTestId('theme-dark').click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await ctx.close();
});

test('"New conversation" asks in an in-app sheet in the chosen language, not a browser popup', async ({ page }) => {
  let browserPopup = false;
  page.on('dialog', (d) => {
    browserPopup = true;
    void d.dismiss();
  });
  await page.goto('/?mute=1&fast=1');
  await page.getByTestId('lang-select').selectOption('te');
  await ask(page, 'నా వాట్సాప్ హ్యాక్ అయింది');
  await expect(lastReply(page)).toBeVisible();
  const sheet = page.getByTestId('confirm-dialog');

  // tapping the dimmed backdrop keeps the chat
  await page.getByTestId('assist-restart').click();
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('h2')).toHaveText('కొత్త సంభాషణ మొదలుపెట్టాలా?');
  await page.mouse.click(5, 5);
  await expect(sheet).toBeHidden();
  await expect(page.getByTestId('assist-messages')).toContainText('వాట్సాప్');
  await expect(page.getByTestId('assist-restart')).toBeFocused();

  // confirming clears it
  await page.getByTestId('assist-restart').click();
  await page.getByTestId('confirm-dialog-confirm').click();
  await expect(sheet).toBeHidden();
  await expect(page.getByTestId('assist-messages')).toHaveCount(0);
  expect(browserPopup).toBe(false);
});
