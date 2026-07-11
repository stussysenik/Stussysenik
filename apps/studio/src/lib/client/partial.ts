// Turn a streamed partial (a deep-partial doc mid-decode) into the largest doc
// the canvas can actually render: keep only sections that fully validate on their
// own, so the skeleton grows section-by-section instead of flickering on
// half-parsed nodes. Returns null until at least one whole section has arrived.
import { docSchema, sectionSchema } from '@makeanything/dsl';
import type { Doc } from '@makeanything/dsl';

export function partialToDoc(partial: unknown): Doc | null {
  if (typeof partial !== 'object' || partial === null) return null;
  const p = partial as { title?: unknown; sections?: unknown };
  const raw = Array.isArray(p.sections) ? p.sections : [];

  const sections = raw.map((s) => sectionSchema.safeParse(s)).filter((r) => r.success).map((r) => r.data);
  if (sections.length === 0) return null;

  const title = typeof p.title === 'string' && p.title.length > 0 ? p.title : 'Untitled';
  const parsed = docSchema.safeParse({ version: 1, title, sections });
  return parsed.success ? parsed.data : null;
}
