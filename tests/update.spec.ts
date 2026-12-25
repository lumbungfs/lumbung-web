import { isOlder } from '../src/lib/update';
import { expect, login, test } from './server';
import { VERSION } from './setup';

const RELEASE = 'https://api.github.com/repos/lumbungfs/lumbung-api/releases/latest';

test('which version is older', () => {
  for (const [version, than, older] of [
    ['1.2.0', '1.3.0', true], ['1.9.0', '1.10.0', true], ['1.2.9', '2.0.0', true], ['1.2.0+3', '1.2.1', true],
    ['1.2.0', '1.2.0', false], ['1.2.0+3', '1.2.0', false], ['2.0.0', '1.9.9', false], ['dev', '1.2.0', false], ['1.2.0', 'nightly', false],
  ] as const) expect(isOlder(version, than), `${version} < ${than}`).toBe(older);
});

test('a new release is shown, and GitHub is asked once a day', async ({ page }) => {
  let asked = 0;
  await page.route(RELEASE, (route) => (asked++, route.fulfill({ json: { tag_name: 'v1.10.0' }, headers: { 'access-control-allow-origin': '*' } })));
  await login(page);
  const link = page.getByRole('link', { name: 'Update available: 1.10.0' });
  await expect(link).toBeVisible();
  await expect(page.getByText(`Lumbung ${VERSION}`)).toBeVisible();
  await page.reload();
  await expect(link).toBeVisible();
  expect(asked).toBe(1);
});

test('the newest version, or no internet: only the version is shown', async ({ page }) => {
  await login(page); // the tests cannot reach GitHub
  await expect(page.getByText(`Lumbung ${VERSION}`)).toBeVisible();
  await page.route(RELEASE, (route) => route.fulfill({ json: { tag_name: `v${VERSION}` }, headers: { 'access-control-allow-origin': '*' } }));
  const answer = page.waitForResponse(RELEASE);
  await page.reload();
  await answer;
  await expect(page.getByText(`Lumbung ${VERSION}`)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Update available' })).toHaveCount(0);
});

test('an API from before 1.2.0 has no version', async ({ page }) => {
  await page.route(/\/api\/$/, async (route) => {
    const res = await route.fetch();
    const { version: _, ...old } = await res.json();
    await route.fulfill({ response: res, json: old });
  });
  await login(page);
  await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
  await expect(page.getByText(/^Lumbung \S*\d/)).toHaveCount(0);
});
