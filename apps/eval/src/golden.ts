// Loads the golden prompt set from `golden/*.json` (SPEC §12). The directory is
// resolved relative to this module and its existence is verified before reading —
// a missing golden set fails closed, never silently to an empty run.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export type Difficulty = 'terse' | 'standard' | 'gnarly';

export interface GoldenPrompt {
  readonly id: string;
  readonly group: string;
  readonly difficulty: Difficulty;
  readonly prompt: string;
}

const GOLDEN_DIR = fileURLToPath(new URL('../golden', import.meta.url));

export function loadGolden(): GoldenPrompt[] {
  const files = readdirSync(GOLDEN_DIR)
    .filter((f) => f.endsWith('.json'))
    .toSorted();
  if (files.length === 0) throw new Error(`No golden prompt files found in ${GOLDEN_DIR}`);

  const prompts: GoldenPrompt[] = [];
  const seen = new Set<string>();
  for (const file of files) {
    const raw = JSON.parse(readFileSync(`${GOLDEN_DIR}/${file}`, 'utf8')) as GoldenPrompt[];
    for (const p of raw) {
      if (seen.has(p.id)) throw new Error(`Duplicate golden prompt id: ${p.id}`);
      seen.add(p.id);
      prompts.push(p);
    }
  }
  return prompts;
}
