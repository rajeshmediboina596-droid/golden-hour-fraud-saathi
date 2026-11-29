import { expect, test, type Page } from '@playwright/test';

/** Sample flow (Hindi story "abhi ... kat gaye" + debit SMS) straight to the result screen. */
async function toResult(page: Page, lang = 'en') {
  await page.addInitScript(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.speak = () => undefined;
  });
  await page.goto('/?tool=complaint&fast=1');
  await page.getByTestId(`lang-${lang}`).click();
  await page.getByTestId('sample-button').click();
  await expect(page.getByTestId('result-screen')).toBeVisible({ timeout: 30_000 });
}

test('golden-hour timer: "just now" story shows the urgent golden-hour message', async ({ page }) => {
  await toResult(page);
  const timer = page.getByTestId('golden-timer');
  await expect(timer).toBeVisible();
  await expect(timer).toHaveAttribute('data-kind', 'now');
  await expect(timer).toContainText('1930');
});

test('golden-hour timer speaks the chosen language', async ({ page }) => {
  await toResult(page, 'te');
  await expect(page.getByTestId('golden-timer')).toContainText('గోల్డెన్ అవర్');
});

test('send to family: shares the plea, script and complaint, never an OTP', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __shared?: ShareData };
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (d: ShareData) => {
        w.__shared = d;
      },
    });
  });
  await toResult(page);
  await page.getByTestId('share-family').click();
  await expect(page.getByTestId('share-family')).toContainText('Shared');
  const shared = await page.evaluate(() => (window as unknown as { __shared?: ShareData }).__shared);
  expect(shared?.text).toContain('Please help me report it now on 1930');
  expect(shared?.text).toMatch(/\d{4} \d{4} \d{4}/); // UTR from the sample SMS, grouped for reading
  expect(shared?.text).toContain('https://cybercrime.gov.in');
  expect(shared?.text).not.toMatch(/\b\d{6}\b(?! *\d)/); // no bare 6-digit OTP-like number
});

test('send to family without a share sheet opens WhatsApp with the text', async ({ page, context }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
  });
  await toResult(page);
  const popup = context.waitForEvent('page');
  await page.getByTestId('share-family').click();
  const wa = await popup;
  expect(wa.url()).toMatch(/^https:\/\/(wa\.me|api\.whatsapp\.com)\//);
  expect(decodeURIComponent(wa.url())).toContain('1930');
  await wa.close();
});

test('call coach: one big line at a time, keyboard friendly, focus returns', async ({ page }) => {
  await toResult(page);
  await page.getByTestId('open-coach').click();
  const coach = page.getByTestId('call-coach');
  await expect(coach).toBeVisible();
  await expect(coach).toHaveAttribute('role', 'dialog');
  await expect(page.getByTestId('coach-progress')).toContainText('Line 1 of');
  await expect(page.getByTestId('coach-next')).toBeFocused();
  await expect(page.getByTestId('coach-prev')).toBeDisabled();
  const first = await page.getByTestId('coach-line').innerText();

  await page.getByTestId('coach-next').click();
  await expect(page.getByTestId('coach-progress')).toContainText('Line 2 of');
  expect(await page.getByTestId('coach-line').innerText()).not.toBe(first);
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByTestId('coach-progress')).toContainText('Line 1 of');

  await expect(page.getByTestId('coach-call')).toHaveAttribute('href', 'tel:1930');
  // walk to the end: the last button says Done and closes
  const total = Number((await page.getByTestId('coach-progress').innerText()).match(/of (\d+)/)![1]);
  for (let i = 1; i < total; i++) await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('coach-next')).toHaveText('Done');
  await page.getByTestId('coach-next').click();
  await expect(coach).toBeHidden();
  await expect(page.getByTestId('open-coach')).toBeFocused();

  // Escape closes too
  await page.getByTestId('open-coach').click();
  await expect(coach).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(coach).toBeHidden();
});

test('call coach fits a 360px phone with no horizontal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await toResult(page, 'kn');
  await page.getByTestId('open-coach').click();
  await expect(page.getByTestId('call-coach')).toBeVisible();
  for (const id of ['coach-next', 'coach-prev', 'coach-call', 'coach-close']) {
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(360.5);
    expect(box.y + box.height).toBeLessThanOrEqual(740.5);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
