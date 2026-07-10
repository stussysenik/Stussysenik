import type { TypeScaleEntry } from '@makeanything/dsl';

// Deterministic text/media/control measurement — no canvas, no DOM (SPEC §4).
// This whole module is intentionally a replaceable heuristic: the canvas-painter
// era can swap it for real font metrics without touching the layout algorithm.

// Average glyph advance as a fraction of font size. A crude but stable heuristic.
export const CHAR_WIDTH_RATIO = 0.52;

// Fixed control heights (px) and the label padding used for their intrinsic width.
export const CONTROL_HEIGHT = { button: 44, input: 44, select: 44, checkbox: 24 } as const;
const CONTROL_MIN_WIDTH = { input: 200, select: 200 } as const;

export const ASPECT_RATIOS = {
  '1:1': [1, 1],
  '4:3': [4, 3],
  '16:9': [16, 9],
  '3:4': [3, 4],
  '21:9': [21, 9],
} as const satisfies Record<string, readonly [number, number]>;

type Aspect = keyof typeof ASPECT_RATIOS;
const DEFAULT_ASPECT: Aspect = '4:3';

// Natural single-line width of a text run.
export function intrinsicTextWidth(text: string, entry: TypeScaleEntry): number {
  return Math.ceil(text.length * entry.size * CHAR_WIDTH_RATIO);
}

// Height of a text run wrapped to `width`. At least one line.
export function textHeight(text: string, entry: TypeScaleEntry, width: number): number {
  const natural = intrinsicTextWidth(text, entry);
  const usable = Math.max(1, width);
  const lines = Math.max(1, Math.ceil(natural / usable));
  return Math.ceil(lines * entry.size * entry.lineHeight);
}

// Media height from aspect ratio and a resolved width (SPEC §4).
export function mediaHeight(aspect: Aspect | undefined, width: number): number {
  const [w, h] = ASPECT_RATIOS[aspect ?? DEFAULT_ASPECT];
  return Math.round((width * h) / w);
}

export function intrinsicControlWidth(
  control: 'button' | 'input' | 'select' | 'checkbox',
  label: string,
  entry: TypeScaleEntry,
): number {
  const text = intrinsicTextWidth(label, entry);
  switch (control) {
    case 'checkbox':
      return CONTROL_HEIGHT.checkbox + 8 + text;
    case 'button':
      return text + 48;
    case 'input':
      return Math.max(text + 32, CONTROL_MIN_WIDTH.input);
    case 'select':
      return Math.max(text + 32, CONTROL_MIN_WIDTH.select);
  }
}

// Default intrinsic width for shrink-sized media, capped by an upper bound.
export const DEFAULT_MEDIA_INTRINSIC_WIDTH = 320;
