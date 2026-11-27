import { expect, test } from '@playwright/test';

for (const width of [360, 768, 1280]) {
  test(`no horizontal overflow at ${width}px (home and result)`, async ({ page }) => {
    await page.addInitScript(() => {
      if ('speechSynthesis' in window) window.speechSynthesis.speak = () => undefined;
    });
    await page.setViewportSize({ width, height: 860 });
    await page.goto('/?fast=1');
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(await overflow()).toBeLessThanOrEqual(0);
    await page.getByTestId('sample-button').click();
    await expect(page.getByTestId('result-screen')).toBeVisible({ timeout: 30_000 });
    expect(await overflow()).toBeLessThanOrEqual(0);
    await expect(page.getByTestId('sticky-bar')).toBeVisible();
  });
}

test('side panel explains the product on wide screens only', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('/');
  await expect(page.getByRole('complementary')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 860 });
  await expect(page.getByRole('complementary')).toBeHidden();
});
