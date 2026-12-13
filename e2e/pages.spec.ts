import { expect, test } from '@playwright/test';

const PAGES = [
  ['/how-it-works', 'How it works'],
  ['/problem', 'The problem'],
  ['/why-voice', 'Why voice'],
  ['/who-its-for', 'Who it’s for'],
  ['/demo', 'Try the demo'],
  ['/demo-video', 'Demo video'],
] as const;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('saathi.lang')) localStorage.setItem('saathi.lang', 'en');
  });
});

for (const [path, title] of PAGES) {
  test(`${path}: its own page with a heading, sub-sections and no horizontal scroll at 390px`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${path}?mute=1`);
    await expect(page.getByTestId(`page-${path.slice(1)}`)).toBeVisible();
    await expect(page.locator('h1')).toBeVisible();
    await expect(page).toHaveTitle(`${title} · Saathi`);
    expect(await page.locator('main h2').count()).toBeGreaterThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    await expect(page.getByTestId('site-footer')).toBeVisible();
  });
}

test('desktop nav moves between pages without a reload and marks the current one', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('/?mute=1');
  await page.evaluate(() => ((window as unknown as { __marker: number }).__marker = 1));
  const nav = page.getByTestId('site-header').getByRole('navigation');
  await nav.getByRole('link', { name: 'The problem' }).click();
  await expect(page).toHaveURL(/\/problem$/);
  await expect(page.getByTestId('page-problem')).toBeVisible();
  await expect(nav.getByRole('link', { name: 'The problem' })).toHaveAttribute('aria-current', 'page');
  // same document: no full reload happened
  expect(await page.evaluate(() => (window as unknown as { __marker?: number }).__marker)).toBe(1);
  await page.goBack();
  await expect(page.getByTestId('home')).toBeVisible();
});

test('the phone menu lists every page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?mute=1');
  await page.getByTestId('menu-toggle').click();
  const menu = page.getByTestId('site-menu');
  for (const [, title] of PAGES) await expect(menu.getByRole('link', { name: title })).toBeVisible();
  await menu.getByRole('link', { name: 'Why voice' }).click();
  await expect(page.getByTestId('page-why-voice')).toBeVisible();
  await expect(menu).toBeHidden();
});

test('demo page: every language has a sample, and one runs to a ready complaint', async ({ page }) => {
  await page.goto('/demo?mute=1');
  await expect(page.getByTestId('demo-samples').getByRole('link')).toHaveCount(11);
  await page.addInitScript(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.speak = () => undefined;
  });
  await page.goto('/?sample=te&fast=1&mute=1');
  await expect(page.getByTestId('result-screen')).toBeVisible({ timeout: 30_000 });
});

test('demo video and demo pages serve the how-to video with captions', async ({ page, request }) => {
  for (const path of ['/demo-video', '/demo']) {
    await page.goto(`${path}?mute=1`);
    const video = page.getByTestId('demo-video');
    await expect(video).toHaveAttribute('src', '/saathi-how-to-use.mp4');
    await expect(video.locator('track')).toHaveAttribute('src', '/saathi-how-to-use.vtt');
  }
  for (const file of ['/saathi-how-to-use.mp4', '/saathi-how-to-use.vtt', '/saathi-video-poster.png']) {
    const res = await request.get(file, { headers: { Range: 'bytes=0-15' } });
    expect(res.status(), file).toBeLessThan(300);
  }
});

test('content pages tell non-English readers they are in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('saathi.lang', 'hi'));
  await page.goto('/problem?mute=1');
  await expect(page.getByTestId('en-only')).toHaveText('यह पेज अभी अंग्रेज़ी में है।');
});

test('an unknown path shows the home page', async ({ page }) => {
  await page.goto('/no-such-page?mute=1');
  await expect(page.getByTestId('home')).toBeVisible();
});
