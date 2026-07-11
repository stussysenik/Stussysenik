import { FIXTURES_BY_ROLE } from '@makeanything/dsl/fixtures';
import { describe, expect, it } from 'vitest';
import { PROMPT_SOURCES, assemble } from './prompt.ts';
import type { PromptSources } from './prompt.ts';

const sources: PromptSources = { doctrine: 'DOCTRINE', vocabulary: 'VOCAB', editContext: 'EDIT-CTX' };

describe('prompt assembly', () => {
  it('orders doctrine then vocabulary, intent verbatim, no edit context on create', () => {
    const { system, prompt } = assemble(sources, { intent: 'a pricing page' });
    expect(system.indexOf('DOCTRINE')).toBeLessThan(system.indexOf('VOCAB'));
    expect(system).not.toContain('EDIT-CTX');
    expect(prompt).toBe('a pricing page');
  });

  it('includes retrieved exemplars between vocabulary and intent', () => {
    const { system } = assemble(sources, { intent: 'x', exemplars: [FIXTURES_BY_ROLE.hero] });
    expect(system).toContain('Retrieved exemplars');
    expect(system.indexOf('VOCAB')).toBeLessThan(system.indexOf('Retrieved exemplars'));
  });

  it('carries the current doc and preserve-ids context on edits', () => {
    const { system } = assemble(sources, { intent: 'add a footer', currentDoc: FIXTURES_BY_ROLE.hero });
    expect(system).toContain('EDIT-CTX');
    expect(system).toContain('Current document');
    expect(system).toContain('Design that ships itself'); // the fixture's headline, canonicalized in
  });

  it('appends the repair error to the prompt on retry', () => {
    const { prompt } = assemble(sources, { intent: 'x', repairError: '- sections.0.role: invalid' });
    expect(prompt).toContain('failed validation');
    expect(prompt).toContain('sections.0.role');
  });

  it('loads real prompt text from the versioned files', () => {
    expect(PROMPT_SOURCES.doctrine).toContain('Mobile-first');
    expect(PROMPT_SOURCES.vocabulary).toContain('layout vocabulary');
    expect(PROMPT_SOURCES.editContext).toContain('Preserve ids');
  });
});
