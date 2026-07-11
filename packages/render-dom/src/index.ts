// @makeanything/render-dom — doc → { html, css } via modern standard CSS
// (flexbox/grid), naturally fluid between the pre-baked device widths. Zero deps,
// no DOM: this package only produces strings (SPEC §5).

import { collectNodeCss } from './geometry.ts';
import type { NodeCss } from './geometry.ts';
import { renderHtml } from './html.ts';
import { buildSkin } from './skin.ts';
import { BREAKPOINTS, DEFAULT_BW_CONFIG } from './types.ts';
import type { BreakpointMode, BwConfig, RenderOpts, RenderResult } from './types.ts';
import type { Doc } from '@makeanything/dsl';

export { DEFAULT_BW_CONFIG, BREAKPOINTS } from './types.ts';
export type { BwConfig, BreakpointMode, RenderOpts, RenderResult } from './types.ts';

export function renderDoc(doc: Doc, opts: RenderOpts = {}): RenderResult {
  const bw: BwConfig | null = opts.bw === undefined ? null : { ...DEFAULT_BW_CONFIG, ...opts.bw };
  const query: BreakpointMode = opts.breakpoints ?? 'media';

  const skin = buildSkin(bw);
  const nodes = collectNodeCss(doc.sections);

  const css = [
    skin.base,
    rootRule(query),
    geometry(nodes, 'base'),
    atRule(query, 'tablet', join(skin.tablet, geometry(nodes, 'tablet'))),
    atRule(query, 'desktop', join(skin.desktop, geometry(nodes, 'desktop'))),
  ]
    .filter(Boolean)
    .join('\n');

  return { html: renderHtml(doc, bw), css };
}

// The render root sets the flow (a vertical stack of sections) and, in container
// mode, becomes the query context sized by `--ma-width` so multiple devices can
// preview on one viewport (SPEC §5.1).
function rootRule(query: BreakpointMode): string {
  const sizing = query === 'container' ? 'container-type:inline-size;width:var(--ma-width, 100%);' : '';
  return `.ma-root{display:flex;flex-direction:column;${sizing}}`;
}

function geometry(nodes: readonly NodeCss[], band: 'base' | 'tablet' | 'desktop'): string {
  return nodes
    .map((n) => rule(n.id, n[band]))
    .filter(Boolean)
    .join('\n');
}

function rule(id: string, decls: Record<string, string>): string {
  const body = Object.entries(decls)
    .map(([k, v]) => `${k}:${v};`)
    .join('');
  return body ? `.ma-${id}{${body}}` : '';
}

function atRule(query: BreakpointMode, band: 'tablet' | 'desktop', body: string): string {
  if (!body.trim()) return '';
  const keyword = query === 'container' ? 'container' : 'media';
  return `@${keyword} (min-width: ${BREAKPOINTS[band]}px){\n${body}\n}`;
}

function join(a: string, b: string): string {
  return [a, b].filter((s) => s.trim()).join('\n');
}
