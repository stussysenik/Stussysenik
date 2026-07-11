// Stable-section diff (SPEC.md §9). A soft contract verified, not trusted: after
// an edit we compare old→new by section id, and a section counts as untouched
// only if its id AND its canonical JSON are unchanged. The studio uses this to
// mark untouched sections in the history UI.
import { canonicalize } from '@makeanything/dsl';
import type { Doc, Section } from '@makeanything/dsl';

export interface SectionDiff {
  readonly untouched: string[];
  readonly changed: string[];
  readonly added: string[];
  readonly removed: string[];
}

// Canonical key for a single section — reuse the doc canonicalizer via a minimal
// wrapper so key ordering and number formatting match the content hash exactly.
function sectionKey(section: Section): string {
  return canonicalize({ version: 1, title: '', sections: [section] } as Doc);
}

export function diffDocs(oldDoc: Doc | null, newDoc: Doc): SectionDiff {
  if (oldDoc === null) {
    return { untouched: [], changed: [], added: newDoc.sections.map((s) => s.id), removed: [] };
  }
  const oldKeys = new Map(oldDoc.sections.map((s) => [s.id, sectionKey(s)]));
  const untouched: string[] = [];
  const changed: string[] = [];
  const added: string[] = [];
  for (const section of newDoc.sections) {
    const prev = oldKeys.get(section.id);
    if (prev === undefined) added.push(section.id);
    else if (prev === sectionKey(section)) untouched.push(section.id);
    else changed.push(section.id);
  }
  const newIds = new Set(newDoc.sections.map((s) => s.id));
  const removed = oldDoc.sections.filter((s) => !newIds.has(s.id)).map((s) => s.id);
  return { untouched, changed, added, removed };
}
