// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
  namespace App {
    // interface Error {}
    // interface Locals {}
    // interface PageData {}
    // interface PageState {}
    // interface Platform {}
  }
}

// Vite `?raw` imports — the versioned prompt files are inlined as strings at build.
declare module '*.md?raw' {
  const content: string;
  export default content;
}

// SvelteKit's module marker so `declare global` is valid — an intentional empty export.
// eslint-disable-next-line unicorn/require-module-specifiers
export {};
