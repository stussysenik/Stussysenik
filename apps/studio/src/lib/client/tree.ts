// Breadcrumb for a selected canvas node (SPEC.md §10) — e.g. `section.hero > row
// > el`. Sections are labelled by role, every other node by its kind.
import type { Doc, LayoutNode } from '@makeanything/dsl';

function walk(node: LayoutNode, id: string, trail: string[]): string[] | null {
  if (node.id === id) return trail;
  if ('children' in node) {
    for (const child of node.children) {
      const found = walk(child, id, [...trail, child.kind]);
      if (found !== null) return found;
    }
  }
  return null;
}

export function breadcrumb(doc: Doc, id: string): string | null {
  for (const section of doc.sections) {
    const base = `section.${section.role}`;
    if (section.id === id) return base;
    for (const child of section.children) {
      const found = walk(child, id, [base, child.kind]);
      if (found !== null) return found.join(' > ');
    }
  }
  return null;
}
