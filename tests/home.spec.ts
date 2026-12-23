import { expect, login, test, upload, card } from './server';

// At home: http://192.168.x.x:3003, no HTTPS. Browsers then drop secure cookies and hide some functions.
test.use({ host: 'lumbung.lan' });

test('login and upload without HTTPS', async ({ page, server }) => {
  await login(page);
  expect(await page.evaluate(() => isSecureContext)).toBe(false);
  await upload(page, [{ name: 'catatan.txt', mimeType: 'text/plain', buffer: Buffer.from('halo') }]);
  await expect(card(page, 'catatan.txt')).toBeVisible();
  expect(server.read('catatan.txt').toString()).toBe('halo');
  await page.reload();
  await expect(card(page, 'catatan.txt')).toBeVisible();
});
