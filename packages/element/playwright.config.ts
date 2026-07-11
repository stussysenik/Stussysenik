import { defineConfig, devices } from '@playwright/test';

// A single headless Chromium project. The DOM check opens the no-build demo over
// file:// — no dev server — so `build` must run first (see the pretest guard in
// the spec file).
export default defineConfig({
  testDir: './test',
  fullyParallel: true,
  reporter: 'list',
  use: { ...devices['Desktop Chrome'] },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
