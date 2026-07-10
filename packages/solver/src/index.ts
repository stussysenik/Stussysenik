// @makeanything/solver — pure, deterministic constraint resolution (SPEC.md §4).
// Zero runtime deps. The solver's rects feed eval lints, the future canvas
// painter, and direct-manipulation hit-testing; the DOM renderer maps the same
// constraints to fluid CSS independently.

export { solve } from './layout.ts';
export type { Rect, ResolvedNode, ResolvedTree, SolverConfig, Warning, WarningCode } from './types.ts';
export {
  CHAR_WIDTH_RATIO,
  CONTROL_HEIGHT,
  ASPECT_RATIOS,
  intrinsicTextWidth,
  textHeight,
  mediaHeight,
} from './measure.ts';
