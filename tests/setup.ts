import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

/** Stands in for the API's address in the build. server.ts puts the real one in while serving. */
export const API_URL = 'http://lumbung-api.test';

/** What the API in the tests says it is. */
export const VERSION = '1.2.0';

export const apiProgram = resolve('node_modules/.cache/lumbung-api.exe'); // the extension is harmless on Linux

/** Builds the website and the real API once, before all tests. */
export default async function () {
  const api = [process.env.LUMBUNG_API, '../lumbung-api', '../storage-api'].find((dir) => dir && existsSync(`${dir}/go.mod`));
  if (!api) throw new Error('Put lumbung-api next to this folder, or set LUMBUNG_API to its path. It needs Go.');
  await Promise.all([
    run('go', ['build', '-ldflags', `-X main.version=${VERSION}`, '-o', apiProgram, './cmd/api'], { cwd: api }),
    // Mode "test" skips .env.production, which may point at a real server.
    run(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--mode', 'test'], { env: { ...process.env, VITE_API_URL: API_URL } }),
  ]);
}
