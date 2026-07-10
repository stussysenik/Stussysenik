import type { Device } from './responsive.ts';
import type { TextLevel } from './schema.ts';

// A single type-scale entry: font size (px), line-height (unitless), weight.
export interface TypeScaleEntry {
  readonly size: number;
  readonly lineHeight: number;
  readonly weight: number;
}

// Default B&W type scale (SPEC §4). Shared verbatim by the solver's text
// measurement and the DOM renderer so both agree on glyph metrics. Only display,
// h1, and h2 change size across devices; line-height and weight are constant.
const desktop = {
  display: { size: 64, lineHeight: 1.1, weight: 700 },
  h1: { size: 48, lineHeight: 1.15, weight: 700 },
  h2: { size: 32, lineHeight: 1.2, weight: 600 },
  h3: { size: 24, lineHeight: 1.3, weight: 600 },
  body: { size: 16, lineHeight: 1.5, weight: 400 },
  small: { size: 14, lineHeight: 1.45, weight: 400 },
  caption: { size: 12, lineHeight: 1.4, weight: 400 },
} as const satisfies Record<TextLevel, TypeScaleEntry>;

const tablet = {
  ...desktop,
  display: { size: 52, lineHeight: 1.1, weight: 700 },
  h1: { size: 40, lineHeight: 1.15, weight: 700 },
  h2: { size: 30, lineHeight: 1.2, weight: 600 },
} as const satisfies Record<TextLevel, TypeScaleEntry>;

const mobile = {
  ...desktop,
  display: { size: 40, lineHeight: 1.1, weight: 700 },
  h1: { size: 32, lineHeight: 1.15, weight: 700 },
  h2: { size: 26, lineHeight: 1.2, weight: 600 },
} as const satisfies Record<TextLevel, TypeScaleEntry>;

export const DEFAULT_TYPE_SCALE = { mobile, tablet, desktop } as const satisfies Record<
  Device,
  Record<TextLevel, TypeScaleEntry>
>;
