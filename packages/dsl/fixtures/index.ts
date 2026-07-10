import { parseDoc } from '../src/index.ts';
import type { Doc, SectionRole } from '../src/index.ts';

// One fixture document per section role (SPEC.md §14 M1). Each is authored as a
// raw object and validated through parseDoc at module load, so an invalid fixture
// fails loudly the moment it is imported. Content is original dummy copy — never
// lorem — because B&W mode renders real text (the "better than a wireframe" claim).
function f(raw: unknown): Doc {
  return parseDoc(raw);
}

const nav = f({
  version: 1,
  title: 'Navigation bar',
  sections: [
    {
      id: 'nav-root',
      kind: 'section',
      role: 'nav',
      padding: { x: 24, y: 16 },
      children: [
        {
          id: 'nav-bar',
          kind: 'row',
          width: { kind: 'fill' },
          alignY: 'centerY',
          spacing: 24,
          children: [
            { id: 'nav-logo', kind: 'el', width: { kind: 'px', value: 40 }, content: { kind: 'media', media: 'logo', aspect: '1:1' } },
            {
              id: 'nav-links',
              kind: 'row',
              width: { kind: 'fill' },
              spacing: 24,
              alignX: 'centerX',
              visible: { base: false, tablet: true },
              children: [
                { id: 'nav-lk1', kind: 'el', content: { kind: 'text', text: 'Product', level: 'body' } },
                { id: 'nav-lk2', kind: 'el', content: { kind: 'text', text: 'Pricing', level: 'body' } },
                { id: 'nav-lk3', kind: 'el', content: { kind: 'text', text: 'Docs', level: 'body' } },
              ],
            },
            {
              id: 'nav-cta',
              kind: 'el',
              width: { kind: 'px', value: 120 },
              content: { kind: 'control', control: 'button', label: 'Sign up' },
            },
          ],
        },
      ],
    },
  ],
});

const hero = f({
  version: 1,
  title: 'Hero',
  sections: [
    {
      id: 'hero-root',
      kind: 'section',
      role: 'hero',
      padding: { x: 24, y: 96 },
      children: [
        {
          id: 'hero-col',
          kind: 'column',
          width: { kind: 'fill' },
          spacing: 24,
          alignX: 'centerX',
          children: [
            { id: 'hero-head', kind: 'el', content: { kind: 'text', text: 'Design that ships itself', level: 'display' } },
            {
              id: 'hero-sub',
              kind: 'el',
              width: { base: { kind: 'fill' }, desktop: { kind: 'px', value: 640 } },
              content: { kind: 'text', text: 'Describe a layout in plain words. Get a clean, responsive page in seconds.', level: 'body' },
            },
            {
              id: 'hero-actions',
              kind: 'row',
              spacing: 12,
              children: [
                { id: 'hero-go', kind: 'el', width: { kind: 'px', value: 160 }, content: { kind: 'control', control: 'button', label: 'Start building' } },
                { id: 'hero-demo', kind: 'el', width: { kind: 'px', value: 160 }, content: { kind: 'control', control: 'button', label: 'Watch demo' } },
              ],
            },
          ],
        },
      ],
    },
  ],
});

const features = f({
  version: 1,
  title: 'Features',
  sections: [
    {
      id: 'feat-root',
      kind: 'section',
      role: 'features',
      padding: { x: 24, y: 64 },
      children: [
        {
          id: 'feat-grid',
          kind: 'grid',
          width: { kind: 'fill' },
          columns: { base: 1, tablet: 3 },
          gap: 32,
          children: [
            {
              id: 'feat-c1',
              kind: 'column',
              spacing: 8,
              children: [
                { id: 'feat-i1', kind: 'el', content: { kind: 'media', media: 'icon', aspect: '1:1' } },
                { id: 'feat-t1', kind: 'el', content: { kind: 'text', text: 'Closed vocabulary', level: 'h3' } },
                { id: 'feat-b1', kind: 'el', content: { kind: 'text', text: 'Every layout is valid by construction — no broken CSS.', level: 'body' } },
              ],
            },
            {
              id: 'feat-c2',
              kind: 'column',
              spacing: 8,
              children: [
                { id: 'feat-i2', kind: 'el', content: { kind: 'media', media: 'icon', aspect: '1:1' } },
                { id: 'feat-t2', kind: 'el', content: { kind: 'text', text: 'Streamed live', level: 'h3' } },
                { id: 'feat-b2', kind: 'el', content: { kind: 'text', text: 'The page fills in as the model thinks. No spinners.', level: 'body' } },
              ],
            },
            {
              id: 'feat-c3',
              kind: 'column',
              spacing: 8,
              children: [
                { id: 'feat-i3', kind: 'el', content: { kind: 'media', media: 'icon', aspect: '1:1' } },
                { id: 'feat-t3', kind: 'el', content: { kind: 'text', text: 'Infinite rewind', level: 'h3' } },
                { id: 'feat-b3', kind: 'el', content: { kind: 'text', text: 'Every version is kept. Branch from any point in history.', level: 'body' } },
              ],
            },
          ],
        },
      ],
    },
  ],
});

const gallery = f({
  version: 1,
  title: 'Gallery',
  sections: [
    {
      id: 'gal-root',
      kind: 'section',
      role: 'gallery',
      padding: 24,
      children: [
        {
          id: 'gal-grid',
          kind: 'grid',
          width: { kind: 'fill' },
          columns: { base: 2, desktop: 4 },
          gap: 16,
          children: [
            { id: 'gal-1', kind: 'el', content: { kind: 'media', media: 'image', aspect: '4:3' } },
            { id: 'gal-2', kind: 'el', content: { kind: 'media', media: 'image', aspect: '4:3' } },
            { id: 'gal-3', kind: 'el', content: { kind: 'media', media: 'image', aspect: '4:3' } },
            { id: 'gal-4', kind: 'el', content: { kind: 'media', media: 'image', aspect: '4:3' } },
          ],
        },
      ],
    },
  ],
});

const testimonials = f({
  version: 1,
  title: 'Testimonials',
  sections: [
    {
      id: 'test-root',
      kind: 'section',
      role: 'testimonials',
      padding: { x: 24, y: 64 },
      children: [
        {
          id: 'test-grid',
          kind: 'grid',
          width: { kind: 'fill' },
          columns: { base: 1, tablet: 2 },
          gap: 24,
          children: [
            {
              id: 'test-c1',
              kind: 'column',
              padding: 24,
              spacing: 16,
              children: [
                { id: 'test-q1', kind: 'el', content: { kind: 'text', text: 'We shipped our marketing site in an afternoon.', level: 'h3' } },
                {
                  id: 'test-a1',
                  kind: 'row',
                  spacing: 8,
                  alignY: 'centerY',
                  children: [
                    { id: 'test-av1', kind: 'el', width: { kind: 'px', value: 40 }, content: { kind: 'media', media: 'avatar', aspect: '1:1' } },
                    { id: 'test-nm1', kind: 'el', content: { kind: 'text', text: 'Ada Okafor, Founder', level: 'small' } },
                  ],
                },
              ],
            },
            {
              id: 'test-c2',
              kind: 'column',
              padding: 24,
              spacing: 16,
              children: [
                { id: 'test-q2', kind: 'el', content: { kind: 'text', text: 'The rewind history alone is worth it.', level: 'h3' } },
                {
                  id: 'test-a2',
                  kind: 'row',
                  spacing: 8,
                  alignY: 'centerY',
                  children: [
                    { id: 'test-av2', kind: 'el', width: { kind: 'px', value: 40 }, content: { kind: 'media', media: 'avatar', aspect: '1:1' } },
                    { id: 'test-nm2', kind: 'el', content: { kind: 'text', text: 'Ravi Menon, Designer', level: 'small' } },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
});

const pricing = f({
  version: 1,
  title: 'Pricing',
  sections: [
    {
      id: 'price-root',
      kind: 'section',
      role: 'pricing',
      padding: { x: 24, y: 64 },
      children: [
        {
          id: 'price-row',
          kind: 'grid',
          width: { kind: 'fill' },
          columns: { base: 1, tablet: 3 },
          gap: 24,
          children: [
            {
              id: 'price-t1',
              kind: 'column',
              padding: 32,
              spacing: 16,
              children: [
                { id: 'price-n1', kind: 'el', content: { kind: 'text', text: 'Starter', level: 'h3' } },
                { id: 'price-p1', kind: 'el', content: { kind: 'text', text: '$0', level: 'display' } },
                { id: 'price-b1', kind: 'el', width: { kind: 'fill' }, content: { kind: 'control', control: 'button', label: 'Choose Starter' } },
              ],
            },
            {
              id: 'price-t2',
              kind: 'column',
              padding: 32,
              spacing: 16,
              children: [
                { id: 'price-n2', kind: 'el', content: { kind: 'text', text: 'Pro', level: 'h3' } },
                { id: 'price-p2', kind: 'el', content: { kind: 'text', text: '$24', level: 'display' } },
                { id: 'price-b2', kind: 'el', width: { kind: 'fill' }, content: { kind: 'control', control: 'button', label: 'Choose Pro' } },
              ],
            },
            {
              id: 'price-t3',
              kind: 'column',
              padding: 32,
              spacing: 16,
              children: [
                { id: 'price-n3', kind: 'el', content: { kind: 'text', text: 'Team', level: 'h3' } },
                { id: 'price-p3', kind: 'el', content: { kind: 'text', text: '$80', level: 'display' } },
                { id: 'price-b3', kind: 'el', width: { kind: 'fill' }, content: { kind: 'control', control: 'button', label: 'Choose Team' } },
              ],
            },
          ],
        },
      ],
    },
  ],
});

const faq = f({
  version: 1,
  title: 'FAQ',
  sections: [
    {
      id: 'faq-root',
      kind: 'section',
      role: 'faq',
      padding: { x: 24, y: 64 },
      children: [
        {
          id: 'faq-col',
          kind: 'column',
          width: { base: { kind: 'fill' }, desktop: { kind: 'px', value: 720 } },
          spacing: 24,
          alignX: 'centerX',
          children: [
            {
              id: 'faq-q1',
              kind: 'column',
              spacing: 4,
              children: [
                { id: 'faq-qt1', kind: 'el', content: { kind: 'text', text: 'Can I export the result?', level: 'h3' } },
                { id: 'faq-qa1', kind: 'el', content: { kind: 'text', text: 'Yes — a single self-contained HTML file with no runtime.', level: 'body' } },
              ],
            },
            {
              id: 'faq-q2',
              kind: 'column',
              spacing: 4,
              children: [
                { id: 'faq-qt2', kind: 'el', content: { kind: 'text', text: 'Does it work on mobile?', level: 'h3' } },
                { id: 'faq-qa2', kind: 'el', content: { kind: 'text', text: 'Every layout resolves across mobile, tablet, and desktop.', level: 'body' } },
              ],
            },
          ],
        },
      ],
    },
  ],
});

const cta = f({
  version: 1,
  title: 'Call to action',
  sections: [
    {
      id: 'cta-root',
      kind: 'section',
      role: 'cta',
      padding: { x: 24, y: 96 },
      children: [
        {
          id: 'cta-col',
          kind: 'column',
          width: { kind: 'fill' },
          spacing: 24,
          alignX: 'centerX',
          children: [
            { id: 'cta-head', kind: 'el', content: { kind: 'text', text: 'Build your first page tonight', level: 'h1' } },
            { id: 'cta-btn', kind: 'el', width: { kind: 'px', value: 200 }, content: { kind: 'control', control: 'button', label: 'Get started free' } },
          ],
        },
      ],
    },
  ],
});

const footer = f({
  version: 1,
  title: 'Footer',
  sections: [
    {
      id: 'foot-root',
      kind: 'section',
      role: 'footer',
      padding: { x: 24, y: 48 },
      children: [
        {
          id: 'foot-row',
          kind: 'row',
          width: { kind: 'fill' },
          spacing: 48,
          children: [
            {
              id: 'foot-c1',
              kind: 'column',
              spacing: 8,
              children: [
                { id: 'foot-h1', kind: 'el', content: { kind: 'text', text: 'Product', level: 'small' } },
                { id: 'foot-l1', kind: 'el', content: { kind: 'text', text: 'Features', level: 'small' } },
                { id: 'foot-l2', kind: 'el', content: { kind: 'text', text: 'Pricing', level: 'small' } },
              ],
            },
            {
              id: 'foot-c2',
              kind: 'column',
              spacing: 8,
              children: [
                { id: 'foot-h2', kind: 'el', content: { kind: 'text', text: 'Company', level: 'small' } },
                { id: 'foot-l3', kind: 'el', content: { kind: 'text', text: 'About', level: 'small' } },
                { id: 'foot-l4', kind: 'el', content: { kind: 'text', text: 'Contact', level: 'small' } },
              ],
            },
            {
              id: 'foot-note',
              kind: 'el',
              width: { kind: 'fill' },
              alignX: 'right',
              content: { kind: 'text', text: '© 2026 make-anything', level: 'caption' },
            },
          ],
        },
      ],
    },
  ],
});

const content = f({
  version: 1,
  title: 'Content',
  sections: [
    {
      id: 'cont-root',
      kind: 'section',
      role: 'content',
      padding: { x: 24, y: 48 },
      children: [
        {
          id: 'cont-col',
          kind: 'column',
          width: { base: { kind: 'fill' }, desktop: { kind: 'px', value: 680 } },
          spacing: 16,
          alignX: 'centerX',
          children: [
            { id: 'cont-h', kind: 'el', content: { kind: 'text', text: 'Why closed beats open', level: 'h2' } },
            { id: 'cont-p1', kind: 'el', content: { kind: 'text', text: 'Open-world HTML lets a model emit anything, including layouts that break.', level: 'body' } },
            { id: 'cont-p2', kind: 'el', content: { kind: 'text', text: 'A closed grammar makes the broken states impossible to represent at all.', level: 'body' } },
          ],
        },
      ],
    },
  ],
});

const form = f({
  version: 1,
  title: 'Form',
  sections: [
    {
      id: 'form-root',
      kind: 'section',
      role: 'form',
      padding: { x: 24, y: 48 },
      children: [
        {
          id: 'form-col',
          kind: 'column',
          width: { base: { kind: 'fill' }, desktop: { kind: 'px', value: 480 } },
          spacing: 16,
          alignX: 'centerX',
          children: [
            { id: 'form-h', kind: 'el', content: { kind: 'text', text: 'Request early access', level: 'h2' } },
            { id: 'form-name', kind: 'el', width: { kind: 'fill' }, content: { kind: 'control', control: 'input', label: 'Full name' } },
            { id: 'form-email', kind: 'el', width: { kind: 'fill' }, content: { kind: 'control', control: 'input', label: 'Work email' } },
            { id: 'form-role', kind: 'el', width: { kind: 'fill' }, content: { kind: 'control', control: 'select', label: 'Team size' } },
            { id: 'form-tos', kind: 'el', content: { kind: 'control', control: 'checkbox', label: 'I agree to the terms' } },
            { id: 'form-submit', kind: 'el', width: { kind: 'fill' }, content: { kind: 'control', control: 'button', label: 'Request access' } },
          ],
        },
      ],
    },
  ],
});

const custom = f({
  version: 1,
  title: 'Custom split',
  sections: [
    {
      id: 'cust-root',
      kind: 'section',
      role: 'custom',
      padding: { x: 24, y: 64 },
      children: [
        {
          id: 'cust-row',
          kind: 'row',
          width: { kind: 'fill' },
          spacing: 32,
          children: [
            {
              id: 'cust-left',
              kind: 'column',
              width: { kind: 'fillPortion', n: 7 },
              spacing: 12,
              children: [
                { id: 'cust-h', kind: 'el', content: { kind: 'text', text: 'A seven-five editorial split', level: 'h1' } },
                { id: 'cust-p', kind: 'el', content: { kind: 'text', text: 'The headline holds the wide column; the media anchors the narrow one.', level: 'body' } },
              ],
            },
            {
              id: 'cust-right',
              kind: 'el',
              width: { kind: 'fillPortion', n: 5 },
              content: { kind: 'media', media: 'image', aspect: '3:4' },
            },
          ],
        },
      ],
    },
  ],
});

export const FIXTURES_BY_ROLE = {
  nav,
  hero,
  features,
  gallery,
  testimonials,
  pricing,
  faq,
  cta,
  footer,
  content,
  form,
  custom,
} as const satisfies Record<SectionRole, Doc>;

export const FIXTURES: ReadonlyArray<{ role: SectionRole; doc: Doc }> = (
  Object.entries(FIXTURES_BY_ROLE) as ReadonlyArray<[SectionRole, Doc]>
).map(([role, doc]) => ({ role, doc }));
