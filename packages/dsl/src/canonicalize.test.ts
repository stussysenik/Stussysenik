import { describe, expect, test } from 'vitest';
import { canonicalize, parseDoc } from './index.ts';
import type { Doc } from './index.ts';
import { FIXTURES_BY_ROLE } from '../fixtures/index.ts';

describe('canonicalize — deterministic JSON (SPEC §3, §8)', () => {
  test('is stable across repeated calls', () => {
    const doc = FIXTURES_BY_ROLE.hero;
    expect(canonicalize(doc)).toBe(canonicalize(doc));
  });

  test('is invariant to source key order', () => {
    const a = { version: 1, title: 'T', extra: [{ x: 1, y: 2 }] } as unknown as Doc;
    const b = { extra: [{ y: 2, x: 1 }], title: 'T', version: 1 } as unknown as Doc;
    expect(canonicalize(a)).toBe(canonicalize(b));
  });

  test('emits no structural whitespace and round-trips through JSON.parse', () => {
    const doc = FIXTURES_BY_ROLE.pricing;
    const s = canonicalize(doc);
    expect(s).not.toContain('\n');
    expect(s).not.toContain(': ');
    expect(JSON.parse(s)).toEqual(JSON.parse(JSON.stringify(doc)));
  });

  test('two documents that parse equal canonicalize equal', () => {
    const raw = {
      version: 1,
      title: 'Eq',
      sections: [
        {
          id: 'sec-eq',
          kind: 'section',
          role: 'hero',
          children: [
            { id: 'el-eq', kind: 'el', content: { kind: 'text', text: 'Hi', level: 'h1' } },
          ],
        },
      ],
    };
    // Re-order top-level keys in the second source; parse normalizes both.
    const reordered = { sections: raw.sections, title: raw.title, version: raw.version };
    expect(canonicalize(parseDoc(raw))).toBe(canonicalize(parseDoc(reordered)));
  });
});
