import { parseDoc } from '@makeanything/dsl';
import type { Doc } from '@makeanything/dsl';
import { describe, expect, it } from 'vitest';
import { loadGolden } from './golden.ts';
import { LINTS, layer1Parse, layer2Solve, layer3Lints } from './layers.ts';
import { composeMockDoc } from './mock.ts';

const lintByCode = (doc: Doc, code: string) => layer3Lints(doc).lints.find((l) => l.code === code);

// A minimal valid two-section page used as a clean baseline for the lints.
const cleanPage: Doc = parseDoc({
  version: 1,
  title: 'Clean',
  sections: [
    {
      id: 'p-hero',
      kind: 'section',
      role: 'hero',
      padding: { x: 24, y: 96 },
      children: [
        {
          id: 'p-hero-col',
          kind: 'column',
          width: { kind: 'fill' },
          spacing: 24,
          children: [
            { id: 'p-hero-h', kind: 'el', content: { kind: 'text', text: 'A real headline', level: 'display' } },
            { id: 'p-hero-b', kind: 'el', content: { kind: 'text', text: 'A real supporting sentence.', level: 'body' } },
          ],
        },
      ],
    },
    {
      id: 'p-cta',
      kind: 'section',
      role: 'cta',
      padding: { x: 24, y: 48 },
      children: [{ id: 'p-cta-b', kind: 'el', content: { kind: 'text', text: 'One more line.', level: 'body' } }],
    },
  ],
});

describe('layer 1 — parse', () => {
  it('passes a valid doc and fails a null', () => {
    expect(layer1Parse(cleanPage).ok).toBe(true);
    expect(layer1Parse(null, 'bad').ok).toBe(false);
  });
});

describe('layer 2 — solve', () => {
  it('reports zero warnings for a clean page', () => {
    expect(layer2Solve(cleanPage)).toEqual({ ok: true, warnings: [] });
  });

  it('flags an overflowing row', () => {
    const overflow = parseDoc({
      version: 1,
      title: 'Overflow',
      sections: [
        {
          id: 'ov-sec',
          kind: 'section',
          role: 'custom',
          children: [
            {
              id: 'ov-row',
              kind: 'row',
              children: [
                { id: 'ov-a', kind: 'el', width: { kind: 'px', value: 1200 }, content: { kind: 'text', text: 'wide', level: 'body' } },
                { id: 'ov-b', kind: 'el', width: { kind: 'px', value: 1200 }, content: { kind: 'text', text: 'wide', level: 'body' } },
              ],
            },
          ],
        },
      ],
    });
    const result = layer2Solve(overflow);
    expect(result.ok).toBe(false);
    expect(result.warnings.some((w) => w.code === 'overflow-x')).toBe(true);
  });
});

describe('layer 3 — lints are pure, deterministic, and importable', () => {
  it('runs standalone on a doc and returns the same verdict twice', () => {
    expect(layer3Lints(cleanPage).ok).toBe(layer3Lints(cleanPage).ok);
    expect(layer3Lints(cleanPage).lints).toHaveLength(LINTS.length);
  });

  it('flags lorem placeholder copy with the offending node id', () => {
    const doc = parseDoc({
      version: 1,
      title: 'Lorem',
      sections: [
        {
          id: 'lo-sec',
          kind: 'section',
          role: 'content',
          children: [{ id: 'lo-el', kind: 'el', content: { kind: 'text', text: 'Lorem ipsum dolor sit', level: 'body' } }],
        },
      ],
    });
    const lint = lintByCode(doc, 'real-copy');
    expect(lint?.ok).toBe(false);
    expect(lint?.failing).toContain('lo-el');
  });

  it('flags a grid with fewer children than columns', () => {
    const doc = parseDoc({
      version: 1,
      title: 'Grid',
      sections: [
        {
          id: 'gr-sec',
          kind: 'section',
          role: 'features',
          children: [
            {
              id: 'gr-grid',
              kind: 'grid',
              columns: 3,
              children: [{ id: 'gr-c1', kind: 'el', content: { kind: 'text', text: 'only one', level: 'body' } }],
            },
          ],
        },
      ],
    });
    const lint = lintByCode(doc, 'grid-children');
    expect(lint?.ok).toBe(false);
    expect(lint?.failing).toContain('gr-grid');
  });

  it('treats page-composition lints as n/a for a single section', () => {
    const nav = composeMockDoc('a nav bar');
    expect(nav.sections).toHaveLength(1);
    expect(lintByCode(nav, 'spacing-variety')?.ok).toBe(true);
    expect(lintByCode(nav, 'type-hierarchy')?.ok).toBe(true);
  });
});

describe('mock generation over the golden set', () => {
  it('produces a solvable, real-copy document for every golden prompt', () => {
    for (const g of loadGolden()) {
      const doc = composeMockDoc(g.prompt);
      expect(doc.sections.length, g.id).toBeGreaterThan(0);
      expect(layer2Solve(doc).ok, `${g.id} solve`).toBe(true);
      expect(lintByCode(doc, 'real-copy')?.ok, `${g.id} real-copy`).toBe(true);
    }
  });
});
