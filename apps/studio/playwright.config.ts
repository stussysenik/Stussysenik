import { defineConfig, devices } from '@playwright/test';

// The M4 walkthrough drives the real studio against the mock provider and a fresh
// SQLite file. `MA_MOCK=1` forces deterministic generations; `MA_DB_PATH` isolates
// a throwaway database that the command wipes on each run.
const PORT = 4173;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false, // one shared server + one DB file — tests share state by design
  workers: 1,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}`, ...devices['Desktop Chrome'] },
  webServer: {
    command: 'rm -f data/e2e.db data/e2e.db-wal data/e2e.db-shm; vite dev --port 4173 --strictPort',
    port: PORT,
    reuseExistingServer: false,
    env: { MA_MOCK: '1', MA_DB_PATH: 'data/e2e.db' },
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
