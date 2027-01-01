import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { defineConfig } from '@playwright/test';

// Chrome was unpacked into the home folder (no root needed). Falls back to a normal system install.
const local = homedir() + '/.local/opt/chrome/google-chrome';

export default defineConfig({
  testDir: 'tests', fullyParallel: true, workers: 4, timeout: 50_000, reporter: 'list', outputDir: 'test-results',
  use: { baseURL: 'http://localhost:3100', viewport: { width: 1440, height: 900 }, actionTimeout: 5000, ...(existsSync(local) ? { launchOptions: { executablePath: local } } : { channel: 'chrome' }) },
  webServer: { command: 'python3 -m http.server 3100 --directory out', url: 'http://localhost:3100', reuseExistingServer: true },
});
