// Deterministic fixture documents for the mock provider (SPEC.md §9). Assembled
// from the DSL role fixtures so a mock create streams several sections onto the
// canvas one after another, and a mock edit appends exactly one section while
// leaving every existing section byte-identical — exercising the stable-id diff.
import { parseDoc } from '@makeanything/dsl';
import type { Doc } from '@makeanything/dsl';
import { FIXTURES_BY_ROLE } from '@makeanything/dsl/fixtures';

export function mockCreateDoc(): Doc {
  return parseDoc({
    version: 1,
    title: 'Untitled layout',
    sections: [
      ...FIXTURES_BY_ROLE.nav.sections,
      ...FIXTURES_BY_ROLE.hero.sections,
      ...FIXTURES_BY_ROLE.features.sections,
      ...FIXTURES_BY_ROLE.cta.sections,
    ],
  });
}

// The mock's "edit": keep the whole current document and append one CTA section.
// Every prior section is preserved verbatim, so the diff marks them untouched and
// the id contract is trivially honored.
export function mockEditDoc(current: Doc): Doc {
  const n = current.sections.length;
  return parseDoc({
    ...current,
    sections: [
      ...current.sections,
      {
        id: `edit-sec-${n}`,
        kind: 'section',
        role: 'cta',
        padding: { x: 24, y: 64 },
        children: [
          {
            id: `edit-col-${n}`,
            kind: 'column',
            width: { kind: 'fill' },
            alignX: 'centerX',
            spacing: 16,
            children: [
              { id: `edit-h-${n}`, kind: 'el', content: { kind: 'text', text: 'Ready when you are', level: 'h2' } },
              {
                id: `edit-b-${n}`,
                kind: 'el',
                content: { kind: 'text', text: 'Ask for a change and the rest of the page stays exactly as it was.', level: 'body' },
              },
              { id: `edit-go-${n}`, kind: 'el', width: { kind: 'px', value: 160 }, content: { kind: 'control', control: 'button', label: 'Start now' } },
            ],
          },
        ],
      },
    ],
  });
}
