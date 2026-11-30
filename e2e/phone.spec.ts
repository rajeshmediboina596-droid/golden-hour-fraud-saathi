import { expect, test, type Page } from '@playwright/test';

// A real phone (isMobile): if anything is wider than the screen, the browser widens the layout
// viewport and the whole page opens zoomed out ("side zoom out"). Checked on the smallest common
// screen with the largest text size, in every language, on the screens with the longest labels.
test.use({ viewport: { width: 320, height: 720 }, isMobile: true, hasTouch: true });

const LANGS = ['en', 'hi', 'te', 'kn', 'ta', 'ml', 'mr', 'bn', 'gu', 'pa', 'or'];

async function expectNoZoomOut(page: Page, where: string) {
  const m = await page.evaluate(() => ({
    layout: window.innerWidth,
    scroll: document.documentElement.scrollWidth,
    zoom: window.visualViewport?.scale ?? 1,
  }));
  expect(m.layout, `${where}: layout viewport`).toBe(320);
  expect(m.scroll, `${where}: page width`).toBeLessThanOrEqual(320);
  expect(m.zoom, `${where}: zoom`).toBeGreaterThanOrEqual(0.99);
}

for (const lang of LANGS) {
  test(`phone 320px, ${lang}, text 130%: no screen is wider than the phone`, async ({ page }) => {
    await page.addInitScript((l) => {
      localStorage.setItem('saathi.lang', l);
      localStorage.setItem('saathi.scale', '1.3');
      if ('speechSynthesis' in window) window.speechSynthesis.speak = () => undefined;
    }, lang);

    await page.goto('/?fast=1&mute=1');
    await expectNoZoomOut(page, 'home');

    // the assistant's chat on the home screen (long replies, long words in some scripts)
    await page.goto('/?demo=1&mute=1');
    const chat = page.getByTestId('text-input');
    if (!(await chat.isVisible())) await page.getByTestId('type-toggle').click();
    await chat.fill('Someone called saying he is from SBI, I shared the OTP and 24,999 rupees were debited');
    await page.getByTestId('text-send').click();
    await expect(page.getByTestId('assist-reply').last()).toBeVisible({ timeout: 30_000 });
    await expectNoZoomOut(page, 'assistant chat');

    // the SMS step (its button label is long in some languages)
    await page.goto('/?tool=complaint&demo=1&mute=1');
    const input = page.getByTestId('text-input');
    if (!(await input.isVisible())) await page.getByTestId('type-toggle').click();
    await input.fill('Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye.');
    await page.getByTestId('text-send').click();
    await expect(page.locator('[data-key="q.fraudsterId"]')).toBeVisible();
    await input.fill('9876543210');
    await page.getByTestId('text-send').click();
    await expect(page.getByTestId('sms-input')).toBeVisible();
    await expectNoZoomOut(page, 'SMS step');

    // the result screen, scrolled to the acknowledgement tracker
    await page.goto(`/?sample=${lang}&fast=1&mute=1`);
    await expect(page.getByTestId('result-screen')).toBeVisible({ timeout: 30_000 });
    await page.getByTestId('ack-save').scrollIntoViewIfNeeded();
    await expectNoZoomOut(page, 'result');
    const save = (await page.getByTestId('ack-save').boundingBox())!;
    expect(save.x + save.width).toBeLessThanOrEqual(320.5);
  });
}
