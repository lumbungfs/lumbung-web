import { card, cards, choose, expect, login, test, upload } from './server';

test('a short hiccup goes unnoticed', async ({ page, server }) => {
  server.put('Kerja/a.txt');
  await login(page);
  server.mode = 'down';
  setTimeout(() => (server.mode = 'up'), 500);
  await card(page, 'Kerja').dblclick();
  await expect(card(page, 'a.txt')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('server down: says so and Try again brings it back', async ({ page, server }) => {
  server.put('Kerja/a.txt');
  await login(page, '/folders/hdd/Kerja');
  await expect(cards(page)).toHaveCount(1);
  server.mode = 'down';
  await choose(page, 'a.txt', 'Rename');
  await page.getByLabel('Name', { exact: true }).fill('b.txt');
  await page.getByRole('dialog').getByRole('button', { name: 'Rename' }).click();
  await expect(page.getByRole('alert')).toContainText('not answering');
  expect(server.has('Kerja/a.txt')).toBe(true);

  await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('button').first().click();
  await expect(page.getByRole('heading', { name: 'Cannot open your files' })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('Please check your server')).toBeVisible();
  server.mode = 'up';
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(card(page, 'Kerja')).toBeVisible();
});

test('a server that hangs is given up', async ({ page, server }) => {
  server.put('Kerja/a.txt');
  await login(page);
  server.mode = 'hang';
  await card(page, 'Kerja').dblclick();
  await expect(page.getByText('taking too long')).toBeVisible({ timeout: 25_000 });
});

test('an upload survives a lost answer', async ({ page, server }) => {
  await login(page);
  server.mode = 'cut';
  await upload(page, [{ name: 'putus.txt', mimeType: 'text/plain', buffer: Buffer.from('sampai utuh') }]);
  await expect(page.getByText('Connection lost. Trying again')).toBeVisible();
  await expect(card(page, 'putus.txt')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(server.read('putus.txt').toString()).toBe('sampai utuh');
});

test('offline is shown', async ({ page, context }) => {
  await login(page);
  await context.setOffline(true);
  await expect(page.getByText('You are offline')).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText('You are offline')).toHaveCount(0);
});
