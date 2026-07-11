import { FIXTURES_BY_ROLE } from '@makeanything/dsl/fixtures';
import { describe, expect, it } from 'vitest';
import { partialToDoc } from './partial.ts';
import { breadcrumb } from './tree.ts';

describe('partialToDoc', () => {
  it('returns null before any whole section arrives', () => {
    expect(partialToDoc({})).toBeNull();
    expect(partialToDoc({ sections: [] })).toBeNull();
    expect(partialToDoc({ sections: [{ id: 'x', kind: 'section' }] })).toBeNull(); // incomplete section
    expect(partialToDoc(undefined)).toBeNull();
  });

  it('keeps only fully-valid sections, dropping a half-parsed trailing one', () => {
    const whole = FIXTURES_BY_ROLE.hero.sections[0];
    const doc = partialToDoc({ title: 'Streaming', sections: [whole, { id: 'half', kind: 'section' }] });
    expect(doc).not.toBeNull();
    expect(doc?.sections).toHaveLength(1);
    expect(doc?.title).toBe('Streaming');
  });

  it('accepts a complete partial as a real doc', () => {
    const doc = partialToDoc({ title: 'Hero', sections: FIXTURES_BY_ROLE.hero.sections });
    expect(doc?.sections).toHaveLength(1);
  });
});

describe('breadcrumb', () => {
  const hero = FIXTURES_BY_ROLE.hero;

  it('labels a section by role', () => {
    expect(breadcrumb(hero, 'hero-root')).toBe('section.hero');
  });

  it('traces the path down to a leaf', () => {
    // hero-root(section) > hero-col(column) > hero-head(el)
    expect(breadcrumb(hero, 'hero-head')).toBe('section.hero > column > el');
  });

  it('returns null for an unknown id', () => {
    expect(breadcrumb(hero, 'nope')).toBeNull();
  });
});
