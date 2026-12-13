import { expect, test } from '@playwright/test';

for (const width of [320, 360, 768, 1280]) {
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

const withMic = ([lang, scale]: string[]) => {
  localStorage.setItem('saathi.lang', lang);
  localStorage.setItem('saathi.scale', scale);
  (window as unknown as Record<string, unknown>).webkitSpeechRecognition = class {
    start() {}
    stop() {}
    abort() {}
  };
};

// Phones: the headline says what the problem is, then the mic, at any text size and in every language.
for (const lang of ['en', 'hi', 'te', 'kn', 'ta', 'ml', 'mr', 'bn', 'gu', 'pa', 'or'] as const) {
  test(`360x740, ${lang}, text 1.5x: the problem headline is on the first screen, above the mic, no overflow`, async ({ page }) => {
    await page.addInitScript(withMic, [lang, '1.5']);
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/?mute=1');
    const title = (await page.locator('#hero-title').boundingBox())!;
    const mic = (await page.getByTestId('mic-button').boundingBox())!;
    expect(title.y + title.height).toBeLessThanOrEqual(740);
    expect(title.y + title.height).toBeLessThan(mic.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}

// On a typical phone the mic is on the first screen too (on very small phones it is one short scroll away).
for (const lang of ['en', 'hi', 'te', 'kn'] as const) {
  test(`390x844, ${lang}: the mic is on the first screen`, async ({ page }) => {
    await page.addInitScript(withMic, [lang, '1']);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/?mute=1');
    const box = (await page.getByTestId('mic-button').boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(844);
  });
}

test('the same website on phone and laptop: a one-task home, every section on /how-it-works, wider on the laptop', async ({ page }) => {
  // the home page does one thing (listen); everything else moved to its own page, reached from the home card
  const pages: Array<[string, string[]]> = [
    ['/', ['hero', 'home-more', 'site-footer']],
    ['/how-it-works', ['page-how-it-works', 'stats', 'how', 'features', 'languages', 'safety', 'faq', 'site-footer']],
  ];
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 860 });
    for (const [path, ids] of pages) {
      await page.goto(`${path}?mute=1`);
      for (const id of ids) await expect(page.getByTestId(id), `${id} on ${path} at ${width}`).toBeAttached();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    }
  }
  await page.goto('/?mute=1');
  await expect(page.getByTestId('stats')).toHaveCount(0);
  // laptop: headline left, voice card right
  const title = (await page.locator('#hero-title').boundingBox())!;
  const mic = (await page.getByTestId('mic-button').boundingBox())!;
  expect(mic.x).toBeGreaterThan(title.x + title.width / 2);
  await expect(page.getByTestId('header-call-1930')).toBeVisible();
  await expect(page.getByTestId('menu-toggle')).toBeHidden();
  // "How it works" on the home card opens the page in place
  await page.getByTestId('home-more').click();
  await expect(page).toHaveURL(/\/how-it-works$/);
  await expect(page.getByTestId('page-how-it-works')).toBeVisible();
});

test('language wall switches the whole site, including Tamil loaded on demand', async ({ page }) => {
  // set English once (an init script would reset it again on reload)
  await page.goto('/how-it-works?mute=1');
  await page.evaluate(() => localStorage.setItem('saathi.lang', 'en'));
  await page.reload();
  await page.getByTestId('langwall-ta').click();
  await expect(page.locator('#hiw-title')).toContainText(/[஀-௿]/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ta');
  await expect(page.getByTestId('langwall-ta')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/?mute=1');
  await expect(page.locator('#hero-title')).toContainText(/[஀-௿]/);
});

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
