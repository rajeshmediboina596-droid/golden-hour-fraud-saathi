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

test('text-size control enlarges the app, persists, and never overflows at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/?mute=1');
  const frame = page.locator('[data-scale]');
  await expect(frame).toHaveAttribute('data-scale', '1');
  const before = (await page.locator('h1').boundingBox())!.height;
  await page.getByTestId('text-size').click();
  await expect(frame).toHaveAttribute('data-scale', '1.15');
  await page.getByTestId('text-size').click();
  await expect(frame).toHaveAttribute('data-scale', '1.3');
  expect((await page.locator('h1').boundingBox())!.height).toBeGreaterThan(before);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await page.reload();
  await expect(frame).toHaveAttribute('data-scale', '1.3');
  await page.getByTestId('text-size').click();
  await expect(frame).toHaveAttribute('data-scale', '1');
});
