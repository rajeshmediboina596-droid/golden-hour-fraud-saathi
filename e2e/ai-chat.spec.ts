import { expect, test } from '@playwright/test';

/**
 * With a key on the server, Saathi's chat replies come from the LLM. The server isn't given a key
 * in tests, so we stand in for /api/health and /api/chat and check the UI uses the reply,
 * sends only masked text, and falls back to the canned line when the LLM fails.
 */
test('chat shows the LLM reply and never sends the OTP', async ({ page }) => {
  let sent: { text: string; lang: string } | undefined;
  await page.route('**/api/health', (r) => r.fulfill({ json: { ok: true, aiAvailable: true, aiProvider: 'sarvam', sttAvailable: false } }));
  await page.route('**/api/chat', async (r) => {
    sent = r.request().postDataJSON();
    await r.fulfill({ json: { aiAvailable: true, fields: {}, reply: 'मुझे अफ़सोस है। किस नंबर से कॉल आया था?', next: 'fraudsterId' } });
  });
  await page.goto('/?demo=1&mute=1');
  await expect(page.getByTestId('ai-status').getByRole('checkbox')).toBeChecked();
  await page.evaluate(() => (window as unknown as { __saathi: { feed: (t: string) => void } }).__saathi.feed('Abhi SBI ke naam se call aaya, OTP 482913 bataya, khate se 24,999 kat gaye.'));
  const bubble = page.locator('[data-testid="bubble-assistant"][data-ai="1"]');
  await expect(bubble).toContainText('किस नंबर से कॉल आया था?');
  expect(sent?.lang).toBe('hi');
  expect(sent?.text).not.toContain('482913');
});

test('falls back to the canned question when the LLM fails', async ({ page }) => {
  await page.route('**/api/health', (r) => r.fulfill({ json: { ok: true, aiAvailable: true, aiProvider: 'sarvam', sttAvailable: false } }));
  await page.route('**/api/chat', (r) => r.fulfill({ status: 502, json: { error: 'down' } }));
  await page.goto('/?demo=1&mute=1');
  await expect(page.getByTestId('ai-status')).toBeVisible();
  await page.evaluate(() => (window as unknown as { __saathi: { feed: (t: string) => void } }).__saathi.feed('Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye.'));
  await expect(page.locator('[data-testid="bubble-assistant"][data-key="q.fraudsterId"]')).toBeVisible();
  await expect(page.locator('[data-testid="bubble-assistant"][data-ai="1"]')).toHaveCount(0);
});
