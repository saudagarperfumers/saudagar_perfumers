import { expect, test } from '@playwright/test';

test('home has no sideways scroll at 360px', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/');
  await page.waitForTimeout(4000); // curtain preloader
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(360);
  expect(errors).toEqual([]);
});

test('legacy ?id= links land on the product page', async ({ page }) => {
  await page.goto('/?id=kasturi');
  await expect(page).toHaveURL(/\/product\/kasturi\/$/);
});

test('unknown pages show the 404', async ({ page }) => {
  await page.goto('/this-does-not-exist/');
  await expect(page.getByRole('heading', { name: 'This page has evaporated' })).toBeVisible();
});

test('account requires sign-in', async ({ page }) => {
  await page.goto('/my-account/');
  await expect(page).toHaveURL(/\/login\/\?next=%2Fmy-account%2F$/);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('sign-up asks only for email and password', async ({ page }) => {
  await page.goto('/register');
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Password')).toBeVisible();
  await expect(page.locator('form input')).toHaveCount(2);
});

test('the old site addresses open real pages', async ({ page }) => {
  await page.goto('/about-us/');
  await expect(page.getByRole('heading', { name: 'About Us', level: 1 })).toBeVisible();
  await page.goto('/faq/');
  await expect(page.getByRole('heading', { name: 'Frequently Asked Questions' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Is delivery free?' })).toBeVisible();
  await page.goto('/categories/');
  await expect(page.locator('a[href="/product-category/mens/"]')).toBeVisible();
  await page.goto('/product-category/mens/');
  await expect(page.getByRole('heading', { name: 'Men', level: 1 })).toBeVisible();
  await page.goto('/shopping-cart/');
  await expect(page.getByText('Your Bag is Currently Empty')).toBeVisible();
  await page.goto('/track-order/');
  await page.getByLabel('Order number').fill('SAU-1');
  await page.getByLabel('Email', { exact: true }).fill('nobody@example.com');
  await page.getByRole('button', { name: 'Track' }).click();
  await expect(page.getByRole('alert')).toContainText('couldn’t find an order');
  await page.goto('/my-account');
  await expect(page).toHaveURL(/\/login\/\?next=%2Fmy-account%2F$/);
});
