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

for (const lang of ['en', 'hi', 'te', 'kn'] as const) {
  for (const scale of ['1', '1.5']) {
    test(`360px, ${lang}, text ${scale}x: result actions and step labels fit on screen`, async ({ page }) => {
      await page.addInitScript(
        ([l, s]) => {
          localStorage.setItem('saathi.lang', l);
          localStorage.setItem('saathi.scale', s);
          if ('speechSynthesis' in window) window.speechSynthesis.speak = () => undefined;
        },
        [lang, scale],
      );
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/?fast=1');
      await page.getByTestId('sample-button').click();
      await expect(page.getByTestId('result-screen')).toBeVisible({ timeout: 30_000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      // every control in the sticky bar is fully on screen (nothing clipped at the right edge)
      for (const id of ['sticky-call', 'sticky-copy']) {
        const box = (await page.getByTestId(id).boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(360.5);
      }
      // step labels are readable, not squeezed to a few pixels or cut off with an ellipsis
      const labels = page.getByTestId('steps').locator('li span:not([aria-hidden])');
      for (const el of await labels.all()) {
        const fits = await el.evaluate((n) => n.scrollWidth <= n.clientWidth + 1 && n.clientWidth > 24);
        expect(fits).toBe(true);
      }
    });
  }
}

for (const lang of ['en', 'te'] as const) {
  test(`360x740, ${lang}, text 1.5x: the mic is on the first screen`, async ({ page }) => {
    await page.addInitScript((l) => {
      localStorage.setItem('saathi.lang', l);
      localStorage.setItem('saathi.scale', '1.5');
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition = class {
        start() {}
        stop() {}
        abort() {}
      };
    }, lang);
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/?mute=1');
    const box = (await page.getByTestId('mic-button').boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(740);
  });
}

test('keyboard focus on the result screen is never hidden under the sticky bar', async ({ page }) => {
  await page.addInitScript(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.speak = () => undefined;
  });
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/?fast=1');
  await page.getByTestId('lang-en').click();
  await page.getByTestId('sample-button').click();
  await expect(page.getByTestId('result-screen')).toBeVisible({ timeout: 30_000 });
  const hidden: string[] = [];
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    const r = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      const bar = document.querySelector('[data-testid="sticky-bar"]');
      if (!el || el === document.body || el === document.documentElement || !bar || bar.contains(el)) return null;
      const a = el.getBoundingClientRect();
      const b = bar.getBoundingClientRect();
      return { id: el.dataset.testid ?? el.textContent?.trim().slice(0, 20) ?? el.tagName, under: a.bottom > b.top + 1 && a.top < b.bottom };
    });
    if (r?.under) hidden.push(r.id);
  }
  expect(hidden).toEqual([]);
});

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
  // the hero stays at 1x on purpose (keeps the mic on screen); the cards below it grow
  const before = (await page.getByTestId('privacy-note').boundingBox())!.height;
  await page.getByTestId('text-size').click();
  await expect(frame).toHaveAttribute('data-scale', '1.15');
  await page.getByTestId('text-size').click();
  await expect(frame).toHaveAttribute('data-scale', '1.3');
  expect((await page.getByTestId('privacy-note').boundingBox())!.height).toBeGreaterThan(before);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await page.reload();
  await expect(frame).toHaveAttribute('data-scale', '1.3');
  await page.getByTestId('text-size').click();
  await expect(frame).toHaveAttribute('data-scale', '1');
});
