import { DEVICE_ORDER, SECTION_ROLES, parseDoc } from '@makeanything/dsl';
import type { Doc } from '@makeanything/dsl';
import { solve } from '@makeanything/solver';
import { describe, expect, it } from 'vitest';
import { CORPUS, EXEMPLAR_COUNT, retrieve } from './index.ts';
import { AESTHETICS } from './types.ts';

const wrap = (fragment: (typeof CORPUS)[number]['fragment']): Doc => ({
  version: 1,
  title: 'Exemplar under test',
  sections: [fragment],
});

describe('corpus completeness', () => {
  it('ships at least 25 exemplars', () => {
    expect(EXEMPLAR_COUNT).toBeGreaterThanOrEqual(25);
  });

  it('represents every section role', () => {
    const covered = new Set(CORPUS.map((e) => e.role));
    for (const role of SECTION_ROLES) expect(covered.has(role)).toBe(true);
  });

  it('spans all three aesthetics', () => {
    const tags = new Set(CORPUS.flatMap((e) => e.styleTags));
    for (const aesthetic of AESTHETICS) expect(tags.has(aesthetic)).toBe(true);
  });

  it('has a unique id and non-empty description for every exemplar', () => {
    const ids = CORPUS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of CORPUS) expect(e.description.length).toBeGreaterThan(0);
  });
});

describe('every fragment parses and solves warning-free at all three devices', () => {
  for (const exemplar of CORPUS) {
    it(exemplar.id, () => {
      const doc = parseDoc(wrap(exemplar.fragment));
      for (const device of DEVICE_ORDER) {
        const tree = solve(doc, device);
        expect(tree.warnings, `${exemplar.id} @ ${device}: ${JSON.stringify(tree.warnings)}`).toEqual([]);
      }
    });
  }
});

describe('retrieve', () => {
  it('ranks role matches ahead of style-only matches', () => {
    const picks = retrieve('pricing', ['editorial'], 3);
    expect(picks).toHaveLength(3);
    for (const p of picks) expect(p.role).toBe('pricing');
  });

  it('honors k and returns at most k', () => {
    expect(retrieve('hero', [], 2)).toHaveLength(2);
    expect(retrieve('nav', []).length).toBeLessThanOrEqual(3);
  });

  it('returns nothing when nothing matches', () => {
    expect(retrieve(undefined, ['nonexistent-aesthetic'])).toEqual([]);
  });

  it('retrieves by style hint alone when role is unknown', () => {
    const picks = retrieve(undefined, ['brutalist'], 3);
    expect(picks.length).toBeGreaterThan(0);
    for (const p of picks) expect(p.styleTags).toContain('brutalist');
  });
});
