import { expect, test, type Page } from '@playwright/test';
import { resetCode } from './helpers';

const OLD = 'secret1234';

async function register(page: Page, email: string) {
  await page.goto('/register/');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(OLD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/my-account\/$/);
}
async function signIn(page: Page, email: string, password: string) {
  await page.goto('/login/');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

test('change password from personal details', async ({ page, browser }) => {
  const email = `e2e+pw${Date.now()}@example.com`;
  await register(page, email);
  // The same person on a second device
  const other = await (await browser.newContext()).newPage();
  await signIn(other, email, OLD);
  await expect(other).toHaveURL(/\/my-account\/$/);

  await page.goto('/my-account/edit-account/');
  const save = page.getByRole('button', { name: 'Change password' });
  await save.click();
  await expect(page.getByText('Enter your current password.')).toBeVisible();
  await page.getByLabel('Current password').fill('wrong12345');
  await page.getByLabel('New password', { exact: true }).fill('fresh12345');
  await page.getByLabel('Confirm new password').fill('fresh1234');
  await save.click();
  await expect(page.getByText("The two passwords don't match.")).toBeVisible();
  await page.getByLabel('Confirm new password').fill('fresh12345');
  await save.click();
  await expect(page.getByText('That is not your current password.')).toBeVisible();
  await page.getByLabel('Current password').fill(OLD);
  await save.click();
  await expect(page.getByText('Password changed.')).toBeVisible();

  // Still signed in here; the other device's session is gone, and only the new password works
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Change password' })).toBeVisible();
  await other.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.endsWith('-auth-token'))!;
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), expires_at: 1 })); // as if an hour passed
  });
  await other.goto('/my-account/');
  await expect(other).toHaveURL(/\/login\//);
  await signIn(other, email, OLD);
  await expect(other.getByRole('alert')).toContainText("don't match");
  await signIn(other, email, 'fresh12345');
  await expect(other).toHaveURL(/\/my-account\/$/);
});

test('reset link: works once, survives a refresh and a refused password, and expired links offer a new one', async ({ page, browser }) => {
  const email = `e2e+reset${Date.now()}@example.com`;
  const first = await (await browser.newContext()).newPage();
  await register(first, email);
  const older = await resetCode(email);
  const code = await resetCode(email);

  // An older link stops working once a newer one is made
  await page.goto(`/reset-password/#reset=${older}`);
  await page.getByLabel('New password').fill('fresh12345');
  await page.getByLabel('Confirm password').fill('fresh12345');
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page.getByRole('alert')).toContainText('Only the link in the latest email works.');
  await page.getByRole('link', { name: 'Send me a new link' }).click();
  await expect(page).toHaveURL(/lost-password/);

  // Opened by a mail scanner first: still usable, because the code is spent only on Save
  const scanner = await (await browser.newContext()).newPage();
  await scanner.goto(`/reset-password/#reset=${code}`);
  await expect(scanner.getByLabel('New password')).toBeVisible();

  await page.goto(`/reset-password/#reset=${code}`);
  await expect(page.getByLabel('New password')).toBeVisible();
  expect(page.url()).not.toContain(code); // gone from the address bar
  await page.reload();
  await page.getByLabel('New password').fill('short');
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page.getByRole('alert')).toContainText('at least 8');
  await page.getByLabel('New password').fill(OLD); // the same as before: refused after the code was used
  await page.getByLabel('Confirm password').fill(OLD);
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page.getByRole('alert')).toContainText('must be different');
  await page.getByLabel('New password').fill('fresh12345');
  await page.getByLabel('Confirm password').fill('fresh12345');
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page).toHaveURL(/\/my-account\/$/);

  // Used up
  await scanner.getByLabel('New password').fill('other12345');
  await scanner.getByLabel('Confirm password').fill('other12345');
  await scanner.getByRole('button', { name: 'Save password' }).click();
  await expect(scanner.getByRole('alert')).toContainText('already used');
});

test('forgot password: checks the address, waits before sending again, says the same for unknown addresses', async ({ page }) => {
  await page.route('**/auth/v1/recover**', (r) => r.fulfill({ json: {} }));
  await page.goto('/my-account/lost-password/');
  await page.getByLabel('Email').fill('not-an-email');
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByRole('alert')).toHaveText('Enter a valid email address.');
  await page.getByLabel('Email').fill('nobody@example.com');
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByRole('status')).toContainText('If an account exists for nobody@example.com');
  await expect(page.getByRole('button', { name: /Send again in \d+s/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Use a different email' }).click();
  await expect(page.getByLabel('Email')).toBeVisible();
});

test('footer: Stay in touch says thank you; unsubscribe asks first and handles a broken link', async ({ page }) => {
  await page.route('**/rpc/subscribe_newsletter', (r) => r.fulfill({ status: 204 }));
  await page.route('**/rpc/email_unsubscribe', (r) => r.fulfill({ json: true }));
  await page.goto('/unsubscribe/?u=00000000-0000-4000-8000-000000000000');
  await page.getByRole('button', { name: 'Unsubscribe' }).click();
  await expect(page.getByRole('heading', { name: 'You are unsubscribed' })).toBeVisible();
  const footer = page.locator('footer');
  await footer.getByLabel('Email address').fill('reader@example.com');
  await footer.getByRole('button', { name: 'Subscribe' }).click();
  await expect(footer.getByRole('status')).toContainText('Thank you');
  await page.goto('/unsubscribe/');
  await expect(page.getByRole('status').first()).toContainText('not complete');
});
