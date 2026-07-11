// Public surface of @makeanything/render-dom (SPEC §5). Zero deps, no DOM — this
// package produces strings (html + css), never touches the document.

// B&W render config (SPEC §5.2). Every field has a shipped default; callers pass
// a partial override.
export interface BwConfig {
  readonly outlineWidth: number; // px, default 1
  readonly showRoleLabels: boolean; // tiny corner role tag, default true
  readonly textMode: 'real' | 'bars'; // default 'real'
  readonly mediaGlyph: 'slash' | 'cross' | 'blank'; // default 'slash'
  readonly ink: string; // default #111
  readonly paper: string; // default #fff
}

export const DEFAULT_BW_CONFIG: BwConfig = {
  outlineWidth: 1,
  showRoleLabels: true,
  textMode: 'real',
  mediaGlyph: 'slash',
  ink: '#111',
  paper: '#fff',
};

// How responsive overrides are expressed. `media` keys off the viewport (the
// export contract, SPEC §5.1); `container` keys off the render root's inline size
// so several devices can preview side by side on one viewport (the studio/element
// case). Both use identical breakpoint values.
export type BreakpointMode = 'media' | 'container';

export interface RenderOpts {
  // Present → B&W wireframe skin. Absent → the neutral preview skin (the themed
  // FULL-DESIGN pass is future work, SPEC §15); `mode="full"` on the element maps
  // here so the attribute is honored today without pre-building that pass.
  readonly bw?: Partial<BwConfig>;
  readonly breakpoints?: BreakpointMode; // default 'media'
}

export interface RenderResult {
  readonly html: string;
  readonly css: string;
}

// The two export-contract breakpoints (SPEC §5.1): midpoints between the pre-baked
// device widths (390/834/1440), rounded to standard steps.
export const BREAKPOINTS = { tablet: 640, desktop: 1152 } as const;
