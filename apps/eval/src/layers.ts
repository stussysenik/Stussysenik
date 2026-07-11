// The reliability gate's scoring core (SPEC §12). Layers 1–3 are pure and
// deterministic — the same doc always scores identically — so they double as the
// future RL reward functions. Nothing here touches the CLI, a provider, or the
// filesystem; every function is importable in isolation.
import { DEVICE_ORDER, resolve } from '@makeanything/dsl';
import type { Doc, LayoutNode, Section } from '@makeanything/dsl';
import { solve } from '@makeanything/solver';
import type { Warning } from '@makeanything/solver';

type Node = LayoutNode | Section;

const MAX_DEPTH = 6; // layout-node nesting under a section root (section = depth 0)
const MIN_SPACING_VALUES = 3;
const MAX_SECTIONS = 12;
const PLACEHOLDER = /\b(lorem|ipsum|placeholder|dummy text|tbd|todo|xxxx|foo bar|sample text)\b/i;

// ─── Layer 1 — parse ─────────────────────────────────────────────────────────

export interface ParseResult {
  readonly ok: boolean;
  readonly error?: string;
}

// The caller parses the raw generation with `parseDoc` and passes the outcome in;
// this keeps layer 1 a pure verdict over an already-validated (or not) document.
export function layer1Parse(doc: Doc | null, error?: string): ParseResult {
  return doc === null ? { ok: false, error: error ?? 'did not validate' } : { ok: true };
}

// ─── Layer 2 — solve ─────────────────────────────────────────────────────────

export interface SolveResult {
  readonly ok: boolean;
  readonly warnings: readonly Warning[];
}

// Solves the doc at all three devices; passes only with zero warnings everywhere.
export function layer2Solve(doc: Doc): SolveResult {
  const warnings = DEVICE_ORDER.flatMap((device) => solve(doc, device).warnings);
  return { ok: warnings.length === 0, warnings };
}

// ─── Layer 3 — discipline lints ──────────────────────────────────────────────

export interface LintResult {
  readonly code: string;
  readonly ok: boolean;
  readonly failing: readonly string[];
  readonly detail?: string;
}

function containerChildren(node: Node): readonly Node[] {
  return 'children' in node ? node.children : [];
}

function walk(node: Node, visit: (n: Node, depth: number) => void, depth = 0): void {
  visit(node, depth);
  for (const child of containerChildren(node)) walk(child, visit, depth + 1);
}

function sections(doc: Doc): readonly Section[] {
  return doc.sections;
}

// Whether the document is a *page* (≥ 2 sections). Page-composition lints below
// only apply to pages — a lone nav or footer fragment is chrome, not a page, and
// "≥3 spacing values per page" / "hierarchy present" are page-level properties.
function isPage(doc: Doc): boolean {
  return doc.sections.length >= 2;
}

// ≥ 3 distinct spacing values across the page (spacing/gap/padding, resolved).
function lintSpacingVariety(doc: Doc): LintResult {
  if (!isPage(doc)) return { code: 'spacing-variety', ok: true, failing: [], detail: 'n/a (single section)' };
  const values = new Set<number>();
  for (const section of sections(doc)) {
    walk(section, (n) => {
      if ('spacing' in n && n.spacing !== undefined) values.add(resolve(n.spacing, 'desktop'));
      if ('gap' in n && n.gap !== undefined) values.add(resolve(n.gap, 'desktop'));
      if (n.padding !== undefined) {
        const p = resolve(n.padding, 'desktop');
        if (typeof p === 'number') values.add(p);
        else {
          values.add(p.x);
          values.add(p.y);
        }
      }
    });
  }
  return {
    code: 'spacing-variety',
    ok: values.size >= MIN_SPACING_VALUES,
    failing: [],
    detail: `${values.size} distinct spacing values`,
  };
}

// A clear voice: at least one display/h1/h2 heading, and body-level text exists.
function lintTypeHierarchy(doc: Doc): LintResult {
  if (!isPage(doc)) return { code: 'type-hierarchy', ok: true, failing: [], detail: 'n/a (single section)' };
  let heading = false;
  let body = false;
  for (const section of sections(doc)) {
    walk(section, (n) => {
      if (n.kind === 'el' && n.content?.kind === 'text') {
        if (n.content.level === 'display' || n.content.level === 'h1' || n.content.level === 'h2') heading = true;
        if (n.content.level === 'body') body = true;
      }
    });
  }
  return { code: 'type-hierarchy', ok: heading && body, failing: [], detail: `heading:${heading} body:${body}` };
}

// Every section carries at least one child.
function lintSectionsNonEmpty(doc: Doc): LintResult {
  const failing = sections(doc)
    .filter((s) => s.children.length === 0)
    .map((s) => s.id);
  return { code: 'sections-non-empty', ok: failing.length === 0, failing };
}

// No layout node nests deeper than MAX_DEPTH below its section root.
function lintDepth(doc: Doc): LintResult {
  const failing: string[] = [];
  for (const section of sections(doc)) {
    walk(section, (n, depth) => {
      if (depth > MAX_DEPTH) failing.push(n.id);
    });
  }
  return { code: 'depth', ok: failing.length === 0, failing, detail: `limit ${MAX_DEPTH}` };
}

// Within any container, direct children use at most two distinct alignX values —
// no ransom-note alignment.
function lintAlignmentConsistency(doc: Doc): LintResult {
  const failing: string[] = [];
  for (const section of sections(doc)) {
    walk(section, (n) => {
      const kids = containerChildren(n);
      if (kids.length < 2) return;
      const aligns = new Set(kids.map((k) => (k.alignX === undefined ? 'left' : resolve(k.alignX, 'desktop'))));
      if (aligns.size > 2) failing.push(n.id);
    });
  }
  return { code: 'alignment-consistency', ok: failing.length === 0, failing };
}

// Every grid has at least as many children as it has columns (no half-empty row).
function lintGridChildren(doc: Doc): LintResult {
  const failing: string[] = [];
  for (const section of sections(doc)) {
    walk(section, (n) => {
      if (n.kind !== 'grid') return;
      const cols = resolve(n.columns, 'desktop');
      if (n.children.length < cols) failing.push(n.id);
    });
  }
  return { code: 'grid-children', ok: failing.length === 0, failing };
}

// Real copy only — reject lorem/placeholder-ese in any text run.
function lintRealCopy(doc: Doc): LintResult {
  const failing: string[] = [];
  for (const section of sections(doc)) {
    walk(section, (n) => {
      if (n.kind === 'el' && n.content?.kind === 'text' && PLACEHOLDER.test(n.content.text)) failing.push(n.id);
    });
  }
  return { code: 'real-copy', ok: failing.length === 0, failing };
}

// Section count within a sane range for a single page.
function lintSectionCount(doc: Doc): LintResult {
  const n = doc.sections.length;
  return { code: 'section-count', ok: n >= 1 && n <= MAX_SECTIONS, failing: [], detail: `${n} sections` };
}

export const LINTS: readonly ((doc: Doc) => LintResult)[] = [
  lintSpacingVariety,
  lintTypeHierarchy,
  lintSectionsNonEmpty,
  lintDepth,
  lintAlignmentConsistency,
  lintGridChildren,
  lintRealCopy,
  lintSectionCount,
];

export interface Layer3Result {
  readonly ok: boolean; // all lints pass
  readonly lints: readonly LintResult[];
}

export function layer3Lints(doc: Doc): Layer3Result {
  const lints = LINTS.map((lint) => lint(doc));
  return { ok: lints.every((l) => l.ok), lints };
}
