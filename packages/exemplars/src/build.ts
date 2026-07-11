// Authoring helpers for the exemplar corpus. They emit raw DSL node objects;
// `sectionSchema.parse` in `ex()` is the type gate (SPEC §13 schema-first), so
// these stay deliberately loose — the taste lives in the structure that reads
// through them, not in the plumbing. Every fragment is validated at module load,
// so a malformed exemplar fails loudly the moment the package is imported.
import { sectionSchema } from '@makeanything/dsl';
import type { Section, SectionRole } from '@makeanything/dsl';
import type { Exemplar } from './types.ts';

type Raw = Record<string, unknown>;
type Opts = Raw;

// ─── Sizes ───────────────────────────────────────────────────────────────────
export const px = (value: number): Raw => ({ kind: 'px', value });
export const fill: Raw = { kind: 'fill' };
export const portion = (n: number): Raw => ({ kind: 'fillPortion', n });

// ─── Leaves ──────────────────────────────────────────────────────────────────
export const text = (id: string, level: string, s: string, extra: Opts = {}): Raw => ({
  id,
  kind: 'el',
  content: { kind: 'text', text: s, level },
  ...extra,
});
export const btn = (id: string, label: string, extra: Opts = {}): Raw => ({
  id,
  kind: 'el',
  content: { kind: 'control', control: 'button', label },
  ...extra,
});
export const field = (id: string, control: string, label: string, extra: Opts = {}): Raw => ({
  id,
  kind: 'el',
  width: fill,
  content: { kind: 'control', control, label },
  ...extra,
});
export const media = (id: string, kind: string, aspect: string, extra: Opts = {}): Raw => ({
  id,
  kind: 'el',
  content: { kind: 'media', media: kind, aspect },
  ...extra,
});

// ─── Containers ────────────────────────────────────────────────────────────────
export const row = (id: string, opts: Opts, ...children: Raw[]): Raw => ({ id, kind: 'row', ...opts, children });
export const col = (id: string, opts: Opts, ...children: Raw[]): Raw => ({ id, kind: 'column', ...opts, children });
export const grid = (id: string, opts: Opts, ...children: Raw[]): Raw => ({ id, kind: 'grid', ...opts, children });

// ─── Exemplar constructor ───────────────────────────────────────────────────
export function ex(
  id: string,
  role: SectionRole,
  styleTags: readonly string[],
  description: string,
  opts: Opts,
  ...children: Raw[]
): Exemplar {
  const fragment = sectionSchema.parse({ id, kind: 'section', role, ...opts, children }) as Section;
  return { id, role, styleTags, description, fragment };
}
