// Dumb tag/keyword retrieval (SPEC §7) — no embeddings in v1. Role match dominates
// style match, style match dominates a loose keyword hit. Pure and deterministic:
// same query, same ranking, with corpus order as the stable tiebreak.
import type { SectionRole } from '@makeanything/dsl';
import { CORPUS } from './corpus.ts';
import type { Exemplar } from './types.ts';

const ROLE_WEIGHT = 100;
const TAG_WEIGHT = 10;
const ROLE_AS_HINT_WEIGHT = 5;
const KEYWORD_WEIGHT = 1;

function score(exemplar: Exemplar, role: SectionRole | undefined, hints: readonly string[]): number {
  let s = role !== undefined && exemplar.role === role ? ROLE_WEIGHT : 0;
  const tags = exemplar.styleTags.map((t) => t.toLowerCase());
  const description = exemplar.description.toLowerCase();
  for (const raw of hints) {
    const hint = raw.toLowerCase().trim();
    if (hint === '') continue;
    if (tags.includes(hint)) s += TAG_WEIGHT;
    else if (exemplar.role === hint) s += ROLE_AS_HINT_WEIGHT;
    else if (tags.some((t) => t.includes(hint)) || description.includes(hint)) s += KEYWORD_WEIGHT;
  }
  return s;
}

// Top-k exemplars by score, positive matches only. An unmatched query returns [];
// the caller decides whether to fall back (SPEC §7 — retrieval stays pure).
export function retrieve(
  role: SectionRole | undefined,
  styleHints: readonly string[] = [],
  k = 3,
): Exemplar[] {
  return CORPUS.map((exemplar, index) => ({ exemplar, index, s: score(exemplar, role, styleHints) }))
    .filter((r) => r.s > 0)
    .toSorted((a, b) => b.s - a.s || a.index - b.index)
    .slice(0, k)
    .map((r) => r.exemplar);
}
