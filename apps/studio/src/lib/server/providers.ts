// Model resolution (SPEC.md §9). Both the live Cerebras model and the mock feed
// the *same* `streamObject` call in `generate.ts` — the mock streams a fixture
// document's JSON as text deltas, so a keyless dev run takes the identical code
// path a live generation would.
import { createCerebras } from '@ai-sdk/cerebras';
import type { LanguageModelV4StreamPart } from '@ai-sdk/provider';
import type { LanguageModel } from 'ai';
import { MockLanguageModelV4, simulateReadableStream } from 'ai/test';
import type { Doc } from '@makeanything/dsl';
import { CEREBRAS_MODEL, cerebrasApiKey } from './config.ts';

export function liveModel(): LanguageModel {
  return createCerebras({ apiKey: cerebrasApiKey() })(CEREBRAS_MODEL);
}

function chunk(text: string, size: number): string[] {
  const parts: string[] = [];
  for (let i = 0; i < text.length; i += size) parts.push(text.slice(i, i + size));
  return parts;
}

// A mock language model that emits `text` in small deltas — the streaming seam.
// `chunkDelayMs` paces it so the studio canvas fills in visibly; tests pass 0 for
// instant completion, or feed deliberately invalid JSON to drive the repair loop.
export function mockModelFromText(text: string, opts: { chunkDelayMs?: number } = {}): LanguageModel {
  const chunks: LanguageModelV4StreamPart[] = [
    { type: 'text-start', id: '0' },
    ...chunk(text, 24).map((delta): LanguageModelV4StreamPart => ({ type: 'text-delta', id: '0', delta })),
    { type: 'text-end', id: '0' },
    {
      type: 'finish',
      finishReason: { unified: 'stop', raw: 'stop' },
      usage: {
        inputTokens: { total: 0, noCache: 0, cacheRead: 0, cacheWrite: 0 },
        outputTokens: { total: 0, text: 0, reasoning: 0 },
      },
    },
  ];
  return new MockLanguageModelV4({
    doStream: async () => ({ stream: simulateReadableStream({ initialDelayInMs: 0, chunkDelayInMs: opts.chunkDelayMs ?? 12, chunks }) }),
  });
}

// The mock "generates" `doc` by streaming its JSON.
export function mockModel(doc: Doc, opts: { chunkDelayMs?: number } = {}): LanguageModel {
  return mockModelFromText(JSON.stringify(doc), opts);
}
