// Live provider (SPEC §9/§12). Loaded dynamically only when `--live` runs with a
// key present, so the mock path never pulls the AI SDK. Assembles the same ordered
// prompt the studio does — doctrine, vocabulary, retrieved exemplars — reading the
// versioned prompt files from disk (the studio uses Vite `?raw`; here it is `fs`).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createCerebras } from '@ai-sdk/cerebras';
import { canonicalize, docJsonSchema } from '@makeanything/dsl';
import type { Doc } from '@makeanything/dsl';
import { retrieve } from '@makeanything/exemplars';
import { generateObject, jsonSchema } from 'ai';
import { detect } from './mock.ts';

// Verified against the Cerebras catalog on 2026-07-11 — mirrors the studio config.
const CEREBRAS_MODEL = 'gemma-4-31b';

function promptFile(name: string): string {
  const path = fileURLToPath(new URL(`../../studio/prompts/${name}`, import.meta.url));
  return readFileSync(path, 'utf8');
}

function assembleSystem(prompt: string): string {
  const doctrine = promptFile('doctrine.md');
  const vocabulary = promptFile('vocabulary.md');
  const { roles, style } = detect(prompt);
  const picks = retrieve(roles[0], style, 3);
  const parts = [doctrine, vocabulary];
  if (picks.length > 0) {
    const rendered = picks
      .map((exemplar) => canonicalize({ version: 1, title: exemplar.description, sections: [exemplar.fragment] }))
      .join('\n\n');
    parts.push(`# Retrieved exemplars\n\nStudy these structures, then design your own:\n\n${rendered}`);
  }
  return parts.join('\n\n---\n\n');
}

// Generate a raw document from the live model. Returns the model's object as-is;
// the caller validates it with `parseDoc` (layer 1).
export async function generateLive(prompt: string, apiKey: string): Promise<unknown> {
  const { object } = await generateObject({
    model: createCerebras({ apiKey })(CEREBRAS_MODEL),
    schema: jsonSchema<Doc>(docJsonSchema()),
    system: assembleSystem(prompt),
    prompt,
  });
  return object;
}
