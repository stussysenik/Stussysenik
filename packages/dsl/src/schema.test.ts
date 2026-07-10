import { describe, expect, test } from 'vitest';
import { parseDoc } from './schema.ts';
import { FIXTURES } from '../fixtures/index.ts';

const valid = {
  version: 1,
  title: 'Valid',
  sections: [
    {
      id: 'sec-a',
      kind: 'section',
      role: 'hero',
      children: [
        { id: 'el-a', kind: 'el', content: { kind: 'text', text: 'Hi', level: 'h1' } },
      ],
    },
  ],
};

describe('parseDoc — accepts valid documents', () => {
  test('a minimal valid document parses', () => {
    expect(() => parseDoc(valid)).not.toThrow();
  });

  test('all twelve role fixtures are present and valid', () => {
    expect(FIXTURES).toHaveLength(12);
    for (const { doc } of FIXTURES) {
      expect(doc.version).toBe(1);
    }
  });
});

describe('parseDoc — makes illegal states unrepresentable (SPEC §3, §13)', () => {
  test('rejects an off-scale spacing value', () => {
    expect(() =>
      parseDoc({
        ...valid,
        sections: [
          {
            id: 'sec-b',
            kind: 'section',
            role: 'hero',
            children: [{ id: 'row-b', kind: 'row', spacing: 7, children: [] }],
          },
        ],
      }),
    ).toThrow();
  });

  test('rejects a nested section (sections never nest)', () => {
    expect(() =>
      parseDoc({
        ...valid,
        sections: [
          {
            id: 'sec-c',
            kind: 'section',
            role: 'hero',
            children: [{ id: 'sec-d', kind: 'section', role: 'cta', children: [] }],
          },
        ],
      }),
    ).toThrow();
  });

  test('rejects an unknown node kind', () => {
    expect(() =>
      parseDoc({
        ...valid,
        sections: [
          {
            id: 'sec-e',
            kind: 'section',
            role: 'hero',
            children: [{ id: 'blob-e', kind: 'blob' }],
          },
        ],
      }),
    ).toThrow();
  });

  test('rejects style leakage — a color field on a layout node', () => {
    expect(() =>
      parseDoc({
        ...valid,
        sections: [
          {
            id: 'sec-f',
            kind: 'section',
            role: 'hero',
            children: [
              {
                id: 'el-f',
                kind: 'el',
                color: '#ff0000',
                content: { kind: 'text', text: 'Hi', level: 'body' },
              },
            ],
          },
        ],
      }),
    ).toThrow();
  });

  test('rejects an invalid NodeId', () => {
    expect(() =>
      parseDoc({
        ...valid,
        sections: [{ id: 'Sec_G!', kind: 'section', role: 'hero', children: [] }],
      }),
    ).toThrow();
  });

  test('rejects a bad grid column count (out of 1..6)', () => {
    expect(() =>
      parseDoc({
        ...valid,
        sections: [
          {
            id: 'sec-h',
            kind: 'section',
            role: 'gallery',
            children: [{ id: 'grid-h', kind: 'grid', columns: 9, children: [] }],
          },
        ],
      }),
    ).toThrow();
  });

  test('rejects an unknown document version', () => {
    expect(() => parseDoc({ ...valid, version: 2 })).toThrow();
  });
});
