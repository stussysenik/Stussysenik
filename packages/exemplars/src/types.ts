import type { Section, SectionRole } from '@makeanything/dsl';

// The three aesthetics the corpus spans (SPEC §7). Style tags are free strings,
// but these three anchor the retrieval vocabulary.
export const AESTHETICS = ['saas-clean', 'editorial', 'brutalist'] as const;
export type Aesthetic = (typeof AESTHETICS)[number];

// A curated section fragment: original dummy structure transcribed from studied
// references, validated to parse and solve warning-free at all three devices.
export interface Exemplar {
  readonly id: string;
  readonly role: SectionRole;
  readonly styleTags: readonly string[];
  readonly description: string;
  readonly fragment: Section;
}
