import { expect, test, type Page } from '@playwright/test';

/**
 * The assistant's engine is a lazy chunk. When it cannot load (network blip, or the server was rebuilt
 * while the tab stayed open), a turn must never hang on "Saathi is reading what you said…".
 */
test.use({ serviceWorkers: 'block' }); // the service worker would serve the chunk from its cache

const ENGINE = /\/assets\/assist-[^/]+\.js$/;

async function ask(page: Page, text: string) {
  const input = page.getByTestId('text-input');
  if (!(await input.isVisible())) await page.getByTestId('type-toggle').click();
  await input.fill(text);
  await page.getByTestId('text-send').click();
}

test('engine fails once: the page reloads and answers the same words', async ({ page }) => {
  let documents = 0;
  page.on('request', (r) => {
    if (r.isNavigationRequest() && r.resourceType() === 'document') documents++;
  });
  // the chunk fails until the page reloads, like a tab left open across a new build
  await page.route(ENGINE, (route) => (documents <= 1 ? route.abort() : route.continue()));
  await page.goto('/?mute=1&fast=1');
  await page.getByTestId('lang-select').selectOption('en');
  await ask(page, 'Okay, hi.');

  await expect.poll(() => documents).toBe(2);
  await expect(page.getByTestId('assist-reply').last()).toBeVisible();
  await expect(page.getByTestId('assist-messages')).toContainText('Okay, hi.');
  await expect(page.getByText(/reading what you said/i)).toHaveCount(0);
});

test('engine never loads: the words come back in the box with a notice, no endless wait', async ({ page }) => {
  await page.route(ENGINE, (route) => route.abort());
  await page.goto('/?mute=1&fast=1');
  await page.getByTestId('lang-select').selectOption('en');
  await ask(page, 'I lost money');

  // first failure reloads; the second, within a minute, gives up gracefully
  await expect(page.getByTestId('text-input')).toHaveValue('I lost money', { timeout: 20_000 });
  await expect(page.getByText(/reading what you said/i)).toHaveCount(0);
  await expect(page.getByText(/not reachable right now/i)).toBeVisible();
});
