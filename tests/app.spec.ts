import { utimesSync } from 'node:fs';
import { card, cards, choose, expect, login, names, test, upload } from './server';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const file = (name: string, content: string | Buffer) => ({ name, mimeType: 'application/octet-stream', buffer: Buffer.from(content) });

test('login and logout', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Password', { exact: true }).fill('salah');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByText('Wrong password')).toBeVisible();

  await login(page);
  expect(await page.evaluate(() => document.cookie), 'the session is hidden from scripts').toBe('');
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/folders/hdd');
  await expect(page).toHaveURL(/\/login$/);
});

test('titles', async ({ page, server }) => {
  server.put('Kerja/a.txt');
  await page.goto('/login');
  await expect(page).toHaveTitle('Log in | Lumbung');
  await login(page);
  await expect(page).toHaveTitle('HDD | Lumbung');
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'HDD' })).toContainText(/^\s*HDD/);
  await card(page, 'Kerja').dblclick();
  await expect(page).toHaveTitle('Kerja | Lumbung');
  await page.getByRole('link', { name: 'Photos' }).click();
  await expect(page).toHaveTitle('Photos | Lumbung');
  await page.goto('/tidak-ada');
  await expect(page).toHaveTitle('Not found | Lumbung');
});

test('folders with special characters', async ({ page, server }) => {
  server.put('foto/Bali #1/pantai 50%.txt', 'halo');
  await login(page);
  await card(page, 'foto').dblclick();
  await card(page, 'Bali #1').dblclick();
  await expect(card(page, 'pantai 50%.txt')).toBeVisible();
  await page.reload();
  await expect(card(page, 'pantai 50%.txt')).toBeVisible();
  await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('button').first().click();
  await expect(page).toHaveURL(/\/folders\/hdd$/);
});

test('new folder', async ({ page, server }) => {
  await login(page);
  await page.getByRole('button', { name: 'Add files' }).click();
  await page.getByRole('menuitem', { name: 'New folder' }).click();
  await page.getByLabel('Name', { exact: true }).fill('a/b');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByRole('alert')).toContainText('without slashes');
  await page.getByLabel('Name', { exact: true }).fill('Baru');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(card(page, 'Baru')).toBeVisible();
  expect(server.has('Baru')).toBe(true);
});

test('upload: large, empty and existing files', async ({ page, server }) => {
  server.put('catatan.txt', 'asli');
  await login(page);
  const large = Buffer.alloc(45 << 20);
  for (let i = 0; i < large.length; i += 4096) large.writeUInt32LE(i, i);

  await upload(page, [file('catatan.txt', 'baru'), file('film.mp4', large), file('kosong.txt', '')]);
  await expect(page.getByRole('heading', { name: '"catatan.txt" already exists' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button').first().click(); // keep the old one
  await expect(card(page, 'film.mp4')).toBeVisible({ timeout: 20_000 });
  await expect(card(page, 'kosong.txt')).toBeVisible();
  expect(server.read('film.mp4').equals(large), 'content is identical').toBe(true);
  expect(server.calls.filter((c) => c.startsWith('PUT') && c.includes('film.mp4')), 'sent in parts').toHaveLength(3);
  expect(server.read('catatan.txt').toString()).toBe('asli');

  await upload(page, [file('catatan.txt', 'baru')]);
  await page.getByRole('dialog').locator('button[type=submit]').click();
  await expect.poll(() => server.read('catatan.txt').toString()).toBe('baru');
});

test('rename and delete', async ({ page, server }) => {
  server.put('film.mp4', 'film');
  server.put('lain.txt', 'lain');
  await login(page);
  const rename = async (from: string, to: string) => {
    await choose(page, from, 'Rename');
    await page.getByLabel('Name', { exact: true }).fill(to);
    await page.getByRole('dialog').getByRole('button', { name: 'Rename' }).click();
  };
  await rename('film.mp4', 'video.mp4');
  await expect(card(page, 'video.mp4')).toBeVisible();
  await rename('video.mp4', 'lain.txt');
  await expect(page.getByRole('alert')).toContainText('exist');
  expect(server.read('lain.txt').toString(), 'nothing is overwritten').toBe('lain');

  await choose(page, 'video.mp4', 'Delete');
  await page.getByRole('button', { name: 'Cancel' }).click();
  expect(server.has('video.mp4')).toBe(true);
  await choose(page, 'video.mp4', 'Delete');
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(card(page, 'video.mp4')).toHaveCount(0);
  expect(server.has('video.mp4')).toBe(false);
});

test('search and photos from every folder', async ({ page, server }) => {
  await login(page);
  // Uploaded, because files put on the disk directly are only indexed by the next scan.
  await upload(page, [file('pantai.png', PNG), file('gunung.png', PNG), file('catatan pantai.txt', 'x')]);
  await expect(cards(page)).toHaveCount(3);
  await page.getByRole('searchbox').fill('pantai');
  await expect(page).toHaveURL(/\?q=pantai$/);
  await expect.poll(async () => (await names(page)).sort()).toEqual(['catatan pantai.txt', 'pantai.png']);

  await page.getByRole('link', { name: 'Photos' }).click();
  await expect.poll(async () => (await names(page)).sort()).toEqual(['gunung.png', 'pantai.png']);
  await expect(page.getByRole('searchbox')).toHaveValue('');
});

test('refresh shows files changed elsewhere', async ({ page, server }) => {
  await login(page);
  await expect(page.getByText('This folder is empty')).toBeVisible();
  server.put('dari-hp.txt');
  await page.getByRole('button', { name: 'Refresh' }).click();
  await expect(card(page, 'dari-hp.txt')).toBeVisible();

  await page.getByRole('link', { name: 'Recent' }).click();
  await expect(card(page, 'dari-hp.txt')).toBeVisible();
  server.put('Dalam/dari-ssh.txt');
  await page.getByRole('button', { name: 'Refresh' }).click();
  await expect(card(page, 'dari-ssh.txt')).toBeVisible();

  await page.goto('/folders/hdd');
  await expect(card(page, 'Dalam')).toBeVisible();
  server.put('lagi.txt');
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); // back on this tab
  await expect(card(page, 'lagi.txt')).toBeVisible();

  server.mode = 'down';
  await page.getByRole('button', { name: 'Refresh' }).click();
  await expect(page.getByRole('alert')).toContainText('Could not refresh');
  await expect(card(page, 'lagi.txt'), 'the files stay').toBeVisible();
});

test('viewer and preview cache', async ({ page, server }) => {
  server.put('a.png', PNG);
  server.put('b.png', PNG);
  await login(page);
  const loaded = () => page.locator('[data-card] img').evaluateAll((all) => all.filter((i) => (i as HTMLImageElement).naturalWidth > 0).length);
  await expect.poll(loaded).toBe(2);

  await choose(page, 'a.png', 'Open');
  const viewer = page.locator('dialog[open]');
  await expect(viewer.locator('img')).toBeVisible();
  const first = await viewer.getAttribute('aria-label');
  await page.keyboard.press((await names(page))[0] === 'a.png' ? 'ArrowRight' : 'ArrowLeft');
  await expect(viewer).not.toHaveAttribute('aria-label', first!);
  await viewer.getByRole('button', { name: 'Close' }).click();
  await expect(viewer).toHaveCount(0);

  server.calls.length = 0;
  await page.reload();
  await expect.poll(loaded).toBe(2);
  expect(server.calls.filter((c) => c.includes('/preview')), 'previews come from the browser cache').toEqual([]);
});

test('long folders load page by page', async ({ page, server }) => {
  server.put('Arsip/Dalam/x.txt');
  for (let i = 1; i <= 60; i++) {
    server.put(`Arsip/catatan ${i}.log`);
    const day = new Date(Date.UTC(2025, 0, i));
    utimesSync(server.path(`Arsip/catatan ${i}.log`), day, day);
  }
  await login(page, '/folders/hdd/Arsip');
  await expect(page.getByText('1 folder, 60 files')).toBeVisible();
  expect(await cards(page).count()).toBeLessThan(61);

  const bottom = () => page.locator('main section').evaluate((e) => e.scrollTo(0, 1e9));
  await expect.poll(async () => (await bottom(), cards(page).count())).toBe(61);
  const lists = server.calls.filter((c) => c.includes('/api/files?') && c.includes('Arsip'));
  expect(lists).toHaveLength(3);
  expect(lists.every((c) => c.includes('limit=25'))).toBe(true);
  expect((await names(page)).slice(1), 'newest first, nothing twice').toEqual(Array.from({ length: 60 }, (_, i) => `catatan ${60 - i}.log`));

  await page.getByRole('button', { name: 'Sort' }).click();
  await page.getByRole('option', { name: 'Name A to Z' }).click();
  await expect.poll(async () => (await names(page)).slice(0, 4)).toEqual(['Dalam', 'catatan 1.log', 'catatan 2.log', 'catatan 3.log']);
  await page.getByRole('button', { name: 'Filter by type' }).click();
  await page.getByRole('option', { name: 'Folders' }).click();
  await expect.poll(() => names(page)).toEqual(['Dalam']);
});

test('dark mode and list view are remembered', async ({ page, server }) => {
  server.put('a.txt');
  await login(page);
  const background = () => page.locator('main').evaluate((e) => getComputedStyle(e).backgroundColor);
  const light = await background();
  await page.getByRole('button', { name: 'Dark mode' }).click();
  await page.getByRole('button', { name: 'List', exact: true }).click();
  await expect(page.locator('tr[data-card]')).toBeVisible();
  await page.reload();
  await expect(page.locator('tr[data-card]')).toBeVisible();
  expect(await background()).not.toBe(light);
  await expect(page.getByRole('button', { name: 'Light mode' })).toBeVisible();
});

test('fits on a phone', async ({ page, server }) => {
  server.put('Laporan keuangan dengan nama yang panjang banget sampai kepotong di layar kecil.xlsx');
  await page.setViewportSize({ width: 360, height: 800 });
  await login(page);
  const sideways = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await expect(cards(page)).toHaveCount(1);
  expect(await sideways()).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'List', exact: true }).click();
  await expect(page.locator('tr[data-card]')).toBeVisible();
  expect(await sideways()).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('link', { name: 'Photos' }).filter({ visible: true })).toBeVisible();
});
