// Generation configuration from the environment. Kept free of `$env` so the
// server modules unit-test outside SvelteKit (SPEC.md §9). `MA_MOCK=1` — or a
// missing key — routes every generation through the deterministic mock provider.

// Verified against the Cerebras catalog (inference-docs.cerebras.ai/models/
// overview) on 2026-07-11: the Gemma 4 31B preview model id. Not a blind guess.
export const CEREBRAS_MODEL = 'gemma-4-31b';

export function cerebrasApiKey(): string | undefined {
  return process.env.CEREBRAS_API_KEY?.trim() || undefined;
}

// Mock when explicitly forced, or whenever no key exists — all UI milestones run
// against the mock until the live key arrives.
export function useMock(): boolean {
  return process.env.MA_MOCK === '1' || cerebrasApiKey() === undefined;
}
