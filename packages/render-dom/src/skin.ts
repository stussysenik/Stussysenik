import { DEFAULT_TYPE_SCALE, TEXT_LEVELS } from '@makeanything/dsl';
import type { BwConfig } from './types.ts';

// The static, doc-independent stylesheet: reset, the shared type scale, and the
// visual "skin". B&W (SPEC §5.2) draws 1px outlines, real text, slashed media and
// outlined controls — no fills, no grays beyond `ink`. The neutral skin (bw null)
// is the placeholder for `mode="full"` until the themed pass lands (SPEC §15).
// Returned split by breakpoint so the caller folds each part into the matching
// media/container block alongside the geometry diffs.
export interface SkinCss {
  readonly base: string;
  readonly tablet: string;
  readonly desktop: string;
}

export function buildSkin(bw: BwConfig | null): SkinCss {
  const skin = bw ? bwSkin(bw) : neutralSkin();
  return {
    base: [RESET, typeBase(), skin].join('\n'),
    tablet: typeDiff('mobile', 'tablet'),
    desktop: typeDiff('tablet', 'desktop'),
  };
}

const RESET = `.ma-root, .ma-root *{box-sizing:border-box;}
.ma-root *{margin:0;}
.ma-root button, .ma-root input, .ma-root select{font:inherit;color:inherit;}`;

// ─── Shared type scale (both skins) ──────────────────────────────────────────

function typeBase(): string {
  return TEXT_LEVELS.map((level) => {
    const e = DEFAULT_TYPE_SCALE.mobile[level];
    return `.ma-text-${level}{font-size:${e.size}px;line-height:${e.lineHeight};font-weight:${e.weight};}`;
  }).join('\n');
}

function typeDiff(from: 'mobile' | 'tablet', to: 'tablet' | 'desktop'): string {
  return TEXT_LEVELS.flatMap((level) => {
    const prev = DEFAULT_TYPE_SCALE[from][level].size;
    const next = DEFAULT_TYPE_SCALE[to][level].size;
    return next === prev ? [] : [`.ma-text-${level}{font-size:${next}px;}`];
  }).join('\n');
}

// ─── B&W skin (SPEC §5.2) ────────────────────────────────────────────────────

function bwSkin(c: BwConfig): string {
  const ow = `${c.outlineWidth}px`;
  const roleLabel = c.showRoleLabels
    ? `.ma-section::before{content:attr(data-ma-role);position:absolute;top:0;left:0;padding:2px 4px;font-size:10px;line-height:1;letter-spacing:0.08em;text-transform:uppercase;background:var(--ma-ink);color:var(--ma-paper);pointer-events:none;}`
    : '';
  const bars =
    c.textMode === 'bars'
      ? `.ma-bars .ma-text-display, .ma-bars .ma-text-h1, .ma-bars .ma-text-h2, .ma-bars .ma-text-h3, .ma-bars .ma-text-body, .ma-bars .ma-text-small, .ma-bars .ma-text-caption{color:transparent;background:var(--ma-ink);border-radius:2px;}`
      : '';
  return [
    `.ma-root{--ma-ink:${c.ink};--ma-paper:${c.paper};color:var(--ma-ink);background:var(--ma-paper);font-family:system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.5;}`,
    `.ma-section, .ma-row, .ma-column, .ma-grid{border:${ow} solid var(--ma-ink);}`,
    `.ma-section{position:relative;}`,
    roleLabel,
    `.ma-media{border:${ow} solid var(--ma-ink);background:${glyphBg(c)};background-repeat:no-repeat;}`,
    ASPECTS,
    `.ma-control{display:flex;align-items:center;}`,
    `.ma-control-checkbox > label{display:flex;align-items:center;gap:8px;}`,
    `.ma-control-button > button, .ma-control-input > input, .ma-control-select > select{width:100%;}`,
    `.ma-control button, .ma-control input, .ma-control select{border:${ow} solid var(--ma-ink);background:transparent;padding:8px 12px;border-radius:0;}`,
    bars,
  ]
    .filter(Boolean)
    .join('\n');
}

// A single/double thin diagonal band across the media box.
function glyphBg(c: BwConfig): string {
  const ow = `${c.outlineWidth}px`;
  const line = (dir: string): string =>
    `linear-gradient(${dir}, transparent calc(50% - ${ow}), var(--ma-ink) calc(50% - ${ow}), var(--ma-ink) calc(50% + ${ow}), transparent calc(50% + ${ow}))`;
  switch (c.mediaGlyph) {
    case 'slash':
      return line('to top right');
    case 'cross':
      return `${line('to top right')}, ${line('to bottom right')}`;
    case 'blank':
      return 'none';
  }
}

const ASPECTS = [
  `.ma-aspect-1-1{aspect-ratio:1/1;}`,
  `.ma-aspect-4-3{aspect-ratio:4/3;}`,
  `.ma-aspect-16-9{aspect-ratio:16/9;}`,
  `.ma-aspect-3-4{aspect-ratio:3/4;}`,
  `.ma-aspect-21-9{aspect-ratio:21/9;}`,
].join('\n');

// ─── Neutral skin (placeholder for mode="full") ──────────────────────────────

function neutralSkin(): string {
  return [
    `.ma-root{--ma-ink:#111;--ma-paper:#fff;color:var(--ma-ink);background:var(--ma-paper);font-family:system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.5;}`,
    `.ma-media{background:#e5e5e5;}`,
    ASPECTS,
    `.ma-control{display:flex;align-items:center;}`,
    `.ma-control-checkbox > label{display:flex;align-items:center;gap:8px;}`,
    `.ma-control-button > button, .ma-control-input > input, .ma-control-select > select{width:100%;}`,
    `.ma-control button, .ma-control input, .ma-control select{border:1px solid #ccc;background:#fff;padding:8px 12px;}`,
  ].join('\n');
}
