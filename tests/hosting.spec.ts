import { expect, login, names, test, upload, card, choose } from './server';

// Cookies, CORS and previews work differently once the API has its own address.
test.use({ apart: true });

test('website and API on different addresses', async ({ page, server }) => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  await page.goto('/folders/hdd');
  await expect(page).toHaveURL(/\/login$/);
  await login(page);
  await upload(page, [{ name: 'foto.png', mimeType: 'image/png', buffer: png }]);
  await expect(card(page, 'foto.png')).toBeVisible();
  await expect.poll(() => page.locator('[data-card] img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1);

  await choose(page, 'foto.png', 'Rename');
  await page.getByLabel('Name', { exact: true }).fill('pantai.png');
  await page.getByRole('dialog').getByRole('button', { name: 'Rename' }).click();
  await expect.poll(() => names(page)).toEqual(['pantai.png']);
  const saved = page.waitForEvent('download');
  await choose(page, 'pantai.png', 'Download');
  expect((await saved).suggestedFilename()).toBe('pantai.png');
  expect(server.read('pantai.png').equals(png)).toBe(true);

  await page.reload();
  await expect(card(page, 'pantai.png')).toBeVisible();
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login$/);
});
