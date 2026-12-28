import { devices, expect, test, type Page } from '@playwright/test';

// On a slow phone connection a page shows the loading screen, never the footer, and opens at its top.
const { defaultBrowserType: _browser, ...pixel } = devices['Pixel 7'];
test.use(pixel);

/** Holds the page's content back until the returned function is called. */
const holdContent = async (page: Page) => {
  let release = () => {};
  const released = new Promise<void>((done) => (release = done));
  await page.route(/\/rest\/v1\/rpc\/(page_content|product_detail|search_products)/, async (r) => {
    await released;
    await r.continue().catch(() => {});
  });
  return release;
};
const loader = (page: Page) => page.locator('main [data-page-loading]');
const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

test.beforeEach(({ page }) => page.addInitScript(() => sessionStorage.setItem('saudagar_intro_seen', '1')));

for (const path of ['/', '/shop/', '/product/kasturi/', '/contact-us/']) {
  test(`${path}: swiping while it loads never shows the footer`, async ({ page }) => {
    const release = await holdContent(page);
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await expect(loader(page)).toBeVisible();
    await page.evaluate(() => window.scrollTo({ top: 99_999, behavior: 'instant' }));
    await expect(page.locator('footer')).toBeHidden();
    release();
    await expect(loader(page)).toHaveCount(0, { timeout: 20_000 });
    await expect(page.locator('footer')).toBeAttached();
    expect(await scrollY(page)).toBeLessThan(200);
  });
}

test('tapping a perfume far down a page: loading screen, then the top of the perfume', async ({ page }) => {
  await page.goto('/shop/');
  const card = page.locator('main img[alt]').nth(8);
  await card.scrollIntoViewIfNeeded();
  const release = await holdContent(page);
  await card.click();
  await expect(page).toHaveURL(/\/product\//);
  await expect(loader(page)).toBeVisible();
  await expect(page.locator('footer')).toBeHidden();
  release();
  await expect(loader(page)).toHaveCount(0, { timeout: 20_000 });
  expect(await scrollY(page)).toBeLessThan(5);
});

test('home content fails to load: a message and Try again, not a blank screen', async ({ page }) => {
  let down = true;
  await page.route(/\/rpc\/page_content/, (r) => (down ? r.abort('connectionfailed') : r.continue()));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /can.t reach the shop/i })).toBeVisible({ timeout: 20_000 });
  down = false;
  await page.getByRole('button', { name: /try again/i }).click();
  await expect(page.getByRole('heading', { name: /can.t reach the shop/i })).toHaveCount(0, { timeout: 20_000 });
});
