import { expect, test } from '@playwright/test';

test('installable, and works fully offline after the first visit', async ({ page, context, request }) => {
  // manifest is served and points at real icons
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest.short_name).toBe('Saathi');
  for (const icon of manifest.icons) expect((await request.get(icon.src)).status()).toBe(200);

  await page.addInitScript(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.speak = () => undefined;
  });
  await page.goto('/?tool=complaint&mute=1');
  await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller), undefined, { timeout: 15_000 });

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.getByTestId('offline-banner')).toBeVisible();
  await expect(page.getByTestId('text-input')).toBeVisible();

  // the whole flow still works: parsing happens on the device
  await page.getByTestId('text-input').fill('Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye.');
  await page.getByTestId('text-send').click();
  await expect(page.getByTestId('field-amount')).toContainText('₹24,999');
  await page.getByTestId('skip-button').click();
  await page.getByTestId('skip-button').click();
  await page.getByTestId('prepare-button').click();
  await expect(page.getByTestId('result-screen')).toBeVisible();
  await expect(page.getByTestId('call-1930')).toHaveAttribute('href', 'tel:1930');
});
