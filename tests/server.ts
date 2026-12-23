import { test as base, expect, type Page } from '@playwright/test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { API_URL, apiProgram } from './setup';

export const PASSWORD = 'rahasia-untuk-tes';

/**
 * up: normal. down: Cloudflare's answer when the server is off. hang: no answer at all.
 * cut: one upload arrives, but its answer gets lost.
 */
type Mode = 'up' | 'down' | 'hang' | 'cut';

interface Server {
  url: string;
  mode: Mode;
  /** API calls since the start, like "GET /api/files?...". */
  calls: string[];
  /** Puts a file on the disk, folders included. */
  put(path: string, content?: string | Buffer): void;
  /** Where a file is on the disk. */
  path(path: string): string;
  read(path: string): Buffer;
  has(path: string): boolean;
}

const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

const listen = async (server: http.Server) => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return (server.address() as { port: number }).port;
};

/** Every test gets its own API with an empty disk, and the built website in front of it (like nginx.conf). */
export const test = base.extend<{ server: Server; errors: string[]; apart: boolean; host: string }>({
  /** Website and API on different addresses, like on Vercel or Cloudflare. Otherwise on one, like in Docker. */
  apart: [false, { option: true }],
  /** lumbung.lan is this machine too, but the browser treats it like any address without HTTPS. */
  host: ['localhost', { option: true }],

  server: async ({ apart, host }, use) => {
    const dir = mkdtempSync(join(tmpdir(), 'lumbung-test-'));
    const disk = join(dir, 'disk');
    mkdirSync(disk);
    const probe = http.createServer();
    const apiPort = await listen(probe);
    probe.close();
    await once(probe, 'close');

    const site = http.createServer((req, res) => handle(req, res));
    const apiSite = http.createServer((req, res) => handle(req, res));
    const url = `http://${host}:${await listen(site)}`;
    const apiUrl = apart ? `http://localhost:${await listen(apiSite)}` : '';

    const api = spawn(apiProgram, {
      cwd: dir, // its search index goes here
      env: { ...process.env, APP_HOST: '127.0.0.1', APP_PORT: `${apiPort}`, PASSWORD, JWT_SECRET: 'k'.repeat(40), STORAGE_MOUNTS: `hdd:${disk}`, WEB_ORIGIN: apart ? url : '' },
    });
    let log = '';
    api.stderr.on('data', (d) => (log += d));

    const handle: http.RequestListener = (req, res) => {
      const path = req.url!.split('?')[0]!;
      if (!path.startsWith('/api/')) {
        const file = join('build', path);
        const found = extname(path) && existsSync(file) ? file : 'build/index.html';
        res.writeHead(200, { 'content-type': types[extname(found)] ?? 'application/octet-stream' });
        if (extname(found) === '.js') return void res.end(readFileSync(found, 'utf8').replaceAll(API_URL, apiUrl));
        return void createReadStream(found).pipe(res);
      }
      server.calls.push(`${req.method} ${req.url}`);
      if (server.mode === 'hang') return;
      if (server.mode === 'down') {
        req.resume();
        return void res.writeHead(502, { 'content-type': 'text/html' }).end('<h1>Bad gateway</h1>');
      }
      const forward = http.request({ host: '127.0.0.1', port: apiPort, path: req.url, method: req.method, headers: req.headers }, (answer) => {
        if (server.mode === 'cut' && req.method === 'PUT') {
          server.mode = 'up';
          return void answer.resume().on('end', () => res.writeHead(502).end());
        }
        res.writeHead(answer.statusCode!, answer.headers);
        answer.pipe(res);
      });
      forward.on('error', () => res.destroy());
      req.pipe(forward);
    };

    const at = (path: string) => resolve(disk, path);
    const server: Server = {
      url,
      mode: 'up',
      calls: [],
      put(path, content = path) {
        mkdirSync(dirname(at(path)), { recursive: true });
        writeFileSync(at(path), content);
      },
      path: at,
      read: (path) => readFileSync(at(path)),
      has: (path) => existsSync(at(path)),
    };
    const ready = () => fetch(`http://127.0.0.1:${apiPort}/ping`).then((r) => r.ok, () => false);
    for (let i = 0; !(await ready()); i++) {
      if (i === 100) throw new Error(`the API did not start:\n${log}`);
      await new Promise((r) => setTimeout(r, 100));
    }

    await use(server);

    for (const s of [site, apiSite]) {
      s.closeAllConnections();
      s.close();
    }
    if (api.exitCode === null) {
      api.kill();
      await once(api, 'exit');
    }
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
    } catch {
      // Windows keeps the folder while ffmpeg finishes a preview. It is in the temp folder anyway.
    }
  },

  baseURL: async ({ server }, use) => use(server.url),

  // Any crash in the page fails the test, whatever it was about.
  errors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.stack ?? e.message));
      page.on('dialog', (d) => (errors.push(`browser popup: ${d.message()}`), d.dismiss()));
      await use(errors);
      expect(errors, 'errors in the page').toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

export async function login(page: Page, to = '/folders/hdd') {
  await page.goto('/login');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/folders/);
  if (to !== '/folders/hdd') await page.goto(to);
}

export const cards = (page: Page) => page.locator('[data-card]');
export const card = (page: Page, name: string) => cards(page).filter({ has: page.getByTitle(name, { exact: true }) });
/** File names on screen, in order. */
export const names = (page: Page) => page.locator('[data-card] [title]').evaluateAll((all) => all.map((e) => e.getAttribute('title')));

export async function choose(page: Page, file: string, action: string) {
  await page.getByRole('button', { name: `Actions for ${file}`, exact: true }).click();
  await page.getByRole('menuitem', { name: action }).click();
}
export const upload = (page: Page, files: string[] | { name: string; mimeType: string; buffer: Buffer }[]) =>
  page.locator('input[type=file][multiple]').setInputFiles(files as never);
