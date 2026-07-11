import { FIXTURES, FIXTURES_BY_ROLE } from '@makeanything/dsl/fixtures';
import { parseDoc } from '@makeanything/dsl';
import { describe, expect, it } from 'vitest';
import { renderDoc } from './index.ts';

// A one-node doc harness for asserting specific constraint → CSS mappings.
function docWith(child: unknown): Parameters<typeof renderDoc>[0] {
  return parseDoc({
    version: 1,
    title: 't',
    sections: [{ id: 'sect-root', kind: 'section', role: 'custom', children: [child] }],
  });
}

describe('constraint → CSS (SPEC §5.1)', () => {
  it('maps container kinds to flex/grid', () => {
    const { css } = renderDoc(
      parseDoc({
        version: 1,
        title: 't',
        sections: [
          {
            id: 'sect-root',
            kind: 'section',
            role: 'custom',
            children: [
              { id: 'a-row', kind: 'row', children: [{ id: 'a-el1', kind: 'el' }] },
              { id: 'a-grid', kind: 'grid', columns: 3, children: [{ id: 'a-el2', kind: 'el' }] },
            ],
          },
        ],
      }),
    );
    expect(css).toContain('.ma-a-row{display:flex;');
    expect(css).toContain('.ma-a-grid{display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));');
  });

  it('maps main-axis sizes in a row (fill / fillPortion / px / shrink)', () => {
    const { css } = renderDoc(
      docWith({
        id: 'the-row',
        kind: 'row',
        children: [
          { id: 'w-fill', kind: 'el', width: { kind: 'fill' } },
          { id: 'w-port', kind: 'el', width: { kind: 'fillPortion', n: 3 } },
          { id: 'w-px', kind: 'el', width: { kind: 'px', value: 120 } },
          { id: 'w-shrink', kind: 'el', width: { kind: 'shrink' } },
        ],
      }),
    );
    expect(css).toContain('.ma-w-fill{flex-grow:1;flex-basis:0;min-width:0;');
    expect(css).toContain('.ma-w-port{flex-grow:3;flex-basis:0;min-width:0;');
    expect(css).toContain('.ma-w-px{flex:0 0 120px;');
    expect(css).toContain('.ma-w-shrink{flex:0 0 auto;');
  });

  it('emits responsive overrides as breakpoint blocks, default media', () => {
    const { css } = renderDoc(
      docWith({
        id: 'resp-grid',
        kind: 'grid',
        columns: { base: 1, tablet: 2, desktop: 4 },
        children: [{ id: 'resp-cell', kind: 'el' }],
      }),
    );
    expect(css).toContain('.ma-resp-grid{display:grid;grid-template-columns:repeat(1, minmax(0, 1fr));');
    expect(css).toContain('@media (min-width: 640px){');
    expect(css).toContain('grid-template-columns:repeat(2, minmax(0, 1fr));');
    expect(css).toContain('@media (min-width: 1152px){');
    expect(css).toContain('grid-template-columns:repeat(4, minmax(0, 1fr));');
  });

  it('uses container queries when asked', () => {
    const { css } = renderDoc(FIXTURES_BY_ROLE.features, { bw: {}, breakpoints: 'container' });
    expect(css).toContain('@container (min-width: 640px){');
    expect(css).toContain('container-type:inline-size');
    expect(css).not.toContain('@media (min-width');
  });

  it('turns a visibility flip into display:none → restore', () => {
    const { css } = renderDoc(
      docWith({
        id: 'vis-el',
        kind: 'row',
        visible: { base: false, tablet: true },
        children: [{ id: 'vis-kid', kind: 'el' }],
      }),
    );
    expect(css).toContain('.ma-vis-el{display:none;}');
    expect(css).toMatch(/@media \(min-width: 640px\)\{[\s\S]*\.ma-vis-el\{[^}]*display:flex/);
  });
});

describe('B&W skin (SPEC §5.2)', () => {
  it('outlines boxes, honors ink/paper and outline width', () => {
    const { css } = renderDoc(FIXTURES_BY_ROLE.hero, { bw: { ink: '#000', paper: '#eee', outlineWidth: 2 } });
    expect(css).toContain('--ma-ink:#000');
    expect(css).toContain('--ma-paper:#eee');
    expect(css).toContain('.ma-section, .ma-row, .ma-column, .ma-grid{border:2px solid var(--ma-ink);}');
  });

  it('renders role labels and media glyphs, drops labels when disabled', () => {
    const on = renderDoc(FIXTURES_BY_ROLE.gallery, { bw: {} }).css;
    expect(on).toContain('.ma-section::before{content:attr(data-ma-role)');
    expect(on).toContain('linear-gradient(to top right');
    const off = renderDoc(FIXTURES_BY_ROLE.gallery, { bw: { showRoleLabels: false } }).css;
    expect(off).not.toContain('content:attr(data-ma-role)');
  });
});

describe('html structure', () => {
  it('mirrors sections in source order with role + id hooks', () => {
    const { html } = renderDoc(FIXTURES_BY_ROLE.nav, { bw: {} });
    expect(html).toContain('<section class="ma-section ma-nav-root" data-ma-id="nav-root" data-ma-role="nav">');
    expect(html).toContain('data-ma-id="nav-cta"');
  });

  it('escapes text content', () => {
    const { html } = renderDoc(
      docWith({ id: 'x-el', kind: 'el', content: { kind: 'text', text: 'a < b & c', level: 'body' } }),
      { bw: {} },
    );
    expect(html).toContain('a &lt; b &amp; c');
  });

  it('renders real semantic controls', () => {
    const { html } = renderDoc(FIXTURES_BY_ROLE.form, { bw: {} });
    expect(html).toContain('<button type="button">Request access</button>');
    expect(html).toContain('placeholder="Full name"');
    expect(html).toContain('<input type="checkbox">');
  });
});

// Full CSS + HTML snapshots for every fixture in B&W, both breakpoint modes.
describe('snapshots', () => {
  for (const { role, doc } of FIXTURES) {
    it(`${role} — media`, () => {
      expect(renderDoc(doc, { bw: {} })).toMatchSnapshot();
    });
    it(`${role} — container`, () => {
      expect(renderDoc(doc, { bw: {}, breakpoints: 'container' }).css).toMatchSnapshot();
    });
  }
});
