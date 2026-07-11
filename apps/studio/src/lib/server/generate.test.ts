import { canonicalize } from '@makeanything/dsl';
import type { Doc } from '@makeanything/dsl';
import { describe, expect, it } from 'vitest';
import { diffDocs } from './diff.ts';
import { runGeneration } from './generate.ts';
import type { GenEvent, ModelFactory } from './generate.ts';
import { mockCreateDoc, mockEditDoc } from './mock-doc.ts';
import { mockModel, mockModelFromText } from './providers.ts';

async function collect(gen: AsyncGenerator<GenEvent>): Promise<GenEvent[]> {
  const events: GenEvent[] = [];
  for await (const ev of gen) events.push(ev);
  return events;
}

const instant = (doc: Doc): ModelFactory => () => mockModel(doc, { chunkDelayMs: 0 });

describe('generation pipeline', () => {
  it('streams partials then a valid final doc through the identical path', async () => {
    const target = mockCreateDoc();
    const events = await collect(runGeneration({ intent: 'a landing page' }, instant(target)));
    const partials = events.filter((e) => e.type === 'partial');
    const final = events.at(-1);

    expect(partials.length).toBeGreaterThan(0); // the skeleton streamed
    expect(final?.type).toBe('final');
    if (final?.type !== 'final') throw new Error('expected final');
    expect(canonicalize(final.doc)).toBe(canonicalize(target));
    expect(final.attempts).toBe(1);
  });

  it('a mid-stream partial is a renderable prefix, not the whole doc', async () => {
    const target = mockCreateDoc();
    const events = await collect(runGeneration({ intent: 'x' }, instant(target)));
    const partials = events.filter((e): e is Extract<GenEvent, { type: 'partial' }> => e.type === 'partial');
    const sectionCounts = partials.map((p) => {
      const doc = p.doc as { sections?: unknown[] };
      return Array.isArray(doc.sections) ? doc.sections.length : 0;
    });
    // Sections accrue over the stream — the last partial has more than the first.
    expect(Math.max(...sectionCounts)).toBeGreaterThan(Math.min(...sectionCounts));
  });

  it('edits append a section and preserve every prior id', async () => {
    const current = mockCreateDoc();
    const target = mockEditDoc(current);
    const events = await collect(runGeneration({ intent: 'add a closing CTA', currentDoc: current }, instant(target)));
    const final = events.at(-1);
    if (final?.type !== 'final') throw new Error('expected final');
    const d = diffDocs(current, final.doc);
    expect(d.untouched).toEqual(current.sections.map((s) => s.id));
    expect(d.added).toHaveLength(1);
  });

  it('repairs once: invalid first attempt, valid second, two attempts total', async () => {
    const invalid = JSON.stringify({ version: 1, title: 'broken', sections: [{ id: 's', kind: 'section', role: 'not-a-role', children: [] }] });
    const good = mockCreateDoc();
    const factory: ModelFactory = (attempt) => (attempt === 1 ? mockModelFromText(invalid, { chunkDelayMs: 0 }) : mockModel(good, { chunkDelayMs: 0 }));
    const events = await collect(runGeneration({ intent: 'x' }, factory));
    const final = events.at(-1);
    if (final?.type !== 'final') throw new Error('expected repaired final');
    expect(final.attempts).toBe(2);
    expect(canonicalize(final.doc)).toBe(canonicalize(good));
  });

  it('surfaces an honest error after two failed attempts', async () => {
    const invalid = JSON.stringify({ version: 1, title: 'broken', sections: [{ id: 's', kind: 'section', role: 'nope', children: [] }] });
    const factory: ModelFactory = () => mockModelFromText(invalid, { chunkDelayMs: 0 });
    const events = await collect(runGeneration({ intent: 'x' }, factory));
    const final = events.at(-1);
    if (final?.type !== 'error') throw new Error('expected error');
    expect(final.attempts).toBe(2);
    expect(final.message).toContain('role');
  });
});
