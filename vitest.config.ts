import { defineConfig } from 'vitest/config';

// Root runner for the pure-TS engine packages, the eval CLI, and the studio's
// framework-free server modules (datagraph, prompt assembly, generation). Those
// deliberately avoid `$app`/`$env` imports so they unit-test here; Svelte
// components are covered by the studio's Playwright walkthrough instead.
export default defineConfig({
  test: {
    include: ['packages/**/*.test.ts', 'apps/eval/**/*.test.ts', 'apps/studio/src/lib/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/.svelte-kit/**'],
  },
});
