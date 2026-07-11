import type { Doc } from '@makeanything/dsl';
import { FIXTURES_BY_ROLE } from '@makeanything/dsl/fixtures';
import { describe, expect, it } from 'vitest';
import { diffDocs } from './diff.ts';
import { mockCreateDoc, mockEditDoc } from './mock-doc.ts';

describe('section diff', () => {
  it('reports every section as added against a null baseline', () => {
    const doc = mockCreateDoc();
    const d = diffDocs(null, doc);
    expect(d.added).toEqual(doc.sections.map((s) => s.id));
    expect(d.untouched).toEqual([]);
  });

  it('marks all prior sections untouched when an edit only appends', () => {
    const before = mockCreateDoc();
    const after = mockEditDoc(before);
    const d = diffDocs(before, after);
    expect(d.untouched).toEqual(before.sections.map((s) => s.id));
    expect(d.added).toHaveLength(1);
    expect(d.changed).toEqual([]);
    expect(d.removed).toEqual([]);
  });

  it('flags a section as changed when its content differs under the same id', () => {
    const before = FIXTURES_BY_ROLE.hero;
    const after: Doc = { ...before, sections: before.sections.map((s) => ({ ...s, role: 'content' as const })) };
    const d = diffDocs(before, after);
    expect(d.changed).toEqual(before.sections.map((s) => s.id));
    expect(d.untouched).toEqual([]);
  });

  it('detects removed sections', () => {
    const before = mockCreateDoc();
    const after: Doc = { ...before, sections: before.sections.slice(0, 2) };
    const d = diffDocs(before, after);
    expect(d.removed).toEqual(before.sections.slice(2).map((s) => s.id));
  });
});
