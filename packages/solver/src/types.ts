import type {
  Device,
  LayoutNode,
  NodeId,
  Section,
  TextLevel,
  TypeScaleEntry,
} from '@makeanything/dsl';

// Integer geometry in device coordinate space, origin top-left of the page.
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export type WarningCode = 'overflow-x' | 'fill-in-unbounded' | 'zero-area';

// Warnings are values, never thrown (SPEC §4). They are the eval harness's food.
export interface Warning {
  readonly code: WarningCode;
  readonly nodeId: NodeId;
  readonly detail?: string;
}

// The doc tree mirrored, every node carrying its resolved rect.
export interface ResolvedNode {
  readonly node: LayoutNode | Section;
  readonly rect: Rect;
  readonly children: ResolvedNode[];
}

export interface ResolvedTree {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  readonly sections: ResolvedNode[];
  readonly warnings: Warning[];
}

export interface SolverConfig {
  // Override the B&W default type scale (e.g. from a theme). Optional.
  readonly typeScale?: Record<Device, Record<TextLevel, TypeScaleEntry>>;
}
