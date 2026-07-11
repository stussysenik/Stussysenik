import { describe, expect, it } from 'vitest';
import { extractHints, retrieveExemplars } from './hints.ts';

describe('extractHints', () => {
  it('picks the earliest role keyword as the primary role', () => {
    expect(extractHints('a pricing table with three tiers').role).toBe('pricing');
    expect(extractHints('editorial hero above the fold').role).toBe('hero');
  });

  it('detects named aesthetics as style hints', () => {
    expect(extractHints('a brutalist testimonials wall').styleHints).toContain('brutalist');
    expect(extractHints('an elegant editorial footer').styleHints).toContain('editorial');
  });

  it('defaults style to saas-clean when no aesthetic is named', () => {
    expect(extractHints('a contact form').styleHints).toEqual(['saas-clean']);
  });

  it('leaves role undefined when no role keyword appears', () => {
    expect(extractHints('make something nice').role).toBeUndefined();
  });
});

describe('retrieveExemplars', () => {
  it('wraps matched fragments as standalone docs', () => {
    const docs = retrieveExemplars('a pricing section, editorial style');
    expect(docs.length).toBeGreaterThan(0);
    for (const doc of docs) {
      expect(doc.version).toBe(1);
      expect(doc.sections).toHaveLength(1);
      expect(doc.sections[0]?.role).toBe('pricing');
    }
  });

  it('still returns exemplars for a bare prompt via the saas-clean default', () => {
    expect(retrieveExemplars('build me a hero').length).toBeGreaterThan(0);
  });
});
