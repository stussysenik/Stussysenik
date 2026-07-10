import { defineConfig } from 'vitest/config';

// Root runner for the pure-TS engine packages and the eval CLI.
// The SvelteKit studio owns its own vitest setup (Svelte plugin) and is excluded here.
export default defineConfig({
  test: {
    include: ['packages/**/*.test.ts', 'apps/eval/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/.svelte-kit/**'],
  },
});
