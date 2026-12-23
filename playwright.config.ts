import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  globalSetup: './tests/setup.ts',
  outputDir: 'node_modules/.cache/playwright', // screenshots and traces of failed tests
  fullyParallel: true,
  workers: 4,
  reporter: 'list',
  use: {
    channel: 'chrome', // the installed Chrome, nothing to download
    viewport: { width: 1280, height: 800 },
    colorScheme: 'light',
    trace: 'retain-on-failure',
    // The tests delete and overwrite files. Whatever the build contains, they can only reach this machine.
    launchOptions: { args: ['--host-resolver-rules=MAP lumbung.lan 127.0.0.1, MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1'] },
  },
});
