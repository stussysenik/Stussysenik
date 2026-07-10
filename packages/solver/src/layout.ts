import {
  DEFAULT_TYPE_SCALE,
  DEVICES,
  assertNever,
  resolve,
} from '@makeanything/dsl';
import type {
  AlignX,
  AlignY,
  Device,
  Doc,
  LayoutNode,
  Padding,
  Section,
  TextLevel,
  TypeScaleEntry,
} from '@makeanything/dsl';
import {
  CONTROL_HEIGHT,
  DEFAULT_MEDIA_INTRINSIC_WIDTH,
  intrinsicControlWidth,
  intrinsicTextWidth,
  mediaHeight,
  textHeight,
} from './measure.ts';
import type { ResolvedNode, ResolvedTree, SolverConfig, Warning } from './types.ts';

type Node = LayoutNode | Section;
type Container = Extract<Node, { children: Node[] }>;

interface Ctx {
  readonly device: Device;
  readonly scale: Record<Device, Record<TextLevel, TypeScaleEntry>>;
  readonly warnings: Warning[];
}

type WidthSpec =
  | { readonly mode: 'px'; readonly value: number }
  | { readonly mode: 'fill'; readonly weight: number }
  | { readonly mode: 'shrink' };

// Pure, deterministic constraint resolution (SPEC §4). Same inputs → identical
// output, forever. Never throws; impossibilities become clamps + warnings.
export function solve(doc: Doc, device: Device, config?: SolverConfig): ResolvedTree {
  const width = DEVICES[device];
  const ctx: Ctx = { device, scale: config?.typeScale ?? DEFAULT_TYPE_SCALE, warnings: [] };
  let y = 0;
  const sections = doc.sections.map((section) => {
    const resolved = layout(section, 0, y, width, ctx);
    y = resolved.rect.y + resolved.rect.h;
    return resolved;
  });
  return { device, width, height: y, sections, warnings: ctx.warnings };
}

// ─── Core recursion ──────────────────────────────────────────────────────────

function layout(node: Node, x: number, y: number, assignedW: number, ctx: Ctx): ResolvedNode {
  if (!isVisible(node, ctx.device)) {
    return { node, rect: { x, y, w: 0, h: 0 }, children: [] };
  }
  const pad = resolvePadding(node, ctx.device);
  const cx = x + pad.left;
  const cy = y + pad.top;
  const cw = Math.max(0, assignedW - pad.left - pad.right);

  let children: ResolvedNode[] = [];
  let contentH = 0;
  switch (node.kind) {
    case 'el':
      contentH = elContentHeight(node, cw, ctx);
      break;
    case 'row':
      ({ children, contentH } = layoutRow(node, cx, cy, cw, ctx));
      break;
    case 'column':
    case 'section':
      ({ children, contentH } = layoutColumn(node, cx, cy, cw, ctx));
      break;
    case 'grid':
      ({ children, contentH } = layoutGrid(node, cx, cy, cw, ctx));
      break;
    default:
      return assertNever(node);
  }

  const h = applyHeightConstraint(node, contentH + pad.top + pad.bottom, ctx);
  const rect = { x, y, w: assignedW, h };
  flagZeroArea(node, rect, ctx);
  return { node, rect, children };
}

// Row: main axis horizontal. Fixed px first, shrink measured, remaining width
// distributed across fill/fillPortion by weight; overflow clamps + warns.
function layoutRow(
  node: Container,
  cx: number,
  cy: number,
  W: number,
  ctx: Ctx,
): { children: ResolvedNode[]; contentH: number } {
  const kids = visibleChildren(node, ctx.device);
  if (kids.length === 0) return { children: [], contentH: 0 };

  const gap = spacingOf(node, ctx.device);
  const gapsTotal = gap * (kids.length - 1);
  const shrinkCap = Math.max(0, W - gapsTotal);

  const slots = kids.map((child) => {
    const spec = widthSpec(child, ctx.device);
    const width =
      spec.mode === 'px'
        ? spec.value
        : spec.mode === 'shrink'
          ? intrinsicWidth(child, shrinkCap, ctx)
          : 0;
    return { child, spec, width };
  });

  const nonFill = slots
    .filter((s) => s.spec.mode !== 'fill')
    .reduce((sum, s) => sum + s.width, 0);
  const fillWeight = slots.reduce(
    (sum, s) => (s.spec.mode === 'fill' ? sum + s.spec.weight : sum),
    0,
  );
  let available = W - gapsTotal - nonFill;

  if (available < 0) {
    ctx.warnings.push({ code: 'overflow-x', nodeId: node.id });
    const factor = nonFill > 0 ? shrinkCap / nonFill : 0;
    for (const s of slots) if (s.spec.mode !== 'fill') s.width = Math.floor(s.width * factor);
    available = 0;
  }

  if (fillWeight > 0 && available > 0) {
    let used = 0;
    let last: (typeof slots)[number] | undefined;
    for (const s of slots) {
      if (s.spec.mode === 'fill') {
        s.width = Math.floor((available * s.spec.weight) / fillWeight);
        used += s.width;
        last = s;
      }
    }
    if (last) last.width += available - used;
  }

  const totalChildW = slots.reduce((sum, s) => sum + s.width, 0);
  const leftover = Math.max(0, W - gapsTotal - totalChildW);
  let px = cx;
  if (fillWeight === 0) {
    const ax = resolveAlignX(node, ctx.device);
    if (ax === 'centerX') px = cx + Math.floor(leftover / 2);
    else if (ax === 'right') px = cx + leftover;
  }

  const laid = slots.map((s) => {
    const rn = layout(s.child, px, cy, s.width, ctx);
    px += s.width + gap;
    return rn;
  });
  const rowH = laid.reduce((max, rn) => Math.max(max, rn.rect.h), 0);
  const children = laid.map((rn) =>
    translateY(rn, crossOffset(resolveAlignY(rn.node, ctx.device), rowH, rn.rect.h)),
  );
  return { children, contentH: rowH };
}

// Column (and section): main axis vertical, unbounded. Cross-axis fill = full
// width; children stack with spacing; each child aligns horizontally by its own
// alignX within the column width.
function layoutColumn(
  node: Container,
  cx: number,
  cy: number,
  W: number,
  ctx: Ctx,
): { children: ResolvedNode[]; contentH: number } {
  const kids = visibleChildren(node, ctx.device);
  const gap = spacingOf(node, ctx.device);
  let y = cy;
  let bottom = cy;
  const children = kids.map((child) => {
    const w = crossAxisWidth(child, W, ctx);
    const placed = layout(child, cx, y, w, ctx);
    const dx = crossOffset(resolveAlignX(child, ctx.device), W, w);
    const aligned = translateX(placed, dx);
    bottom = aligned.rect.y + aligned.rect.h;
    y = bottom + gap;
    return aligned;
  });
  return { children, contentH: kids.length === 0 ? 0 : bottom - cy };
}

// Grid: row-major flow, equal columns, gap from scale, row height = tallest cell.
function layoutGrid(
  node: Extract<Node, { kind: 'grid' }>,
  cx: number,
  cy: number,
  W: number,
  ctx: Ctx,
): { children: ResolvedNode[]; contentH: number } {
  const kids = visibleChildren(node, ctx.device);
  if (kids.length === 0) return { children: [], contentH: 0 };

  const cols = clamp(resolve(node.columns, ctx.device), 1, 6);
  const gap = gridGap(node, ctx.device);
  const colW = Math.max(0, Math.floor((W - gap * (cols - 1)) / cols));

  const children: ResolvedNode[] = [];
  let y = cy;
  for (let i = 0; i < kids.length; i += cols) {
    const rowKids = kids.slice(i, i + cols);
    const laid = rowKids.map((child, j) => layout(child, cx + j * (colW + gap), y, colW, ctx));
    const rowH = laid.reduce((max, rn) => Math.max(max, rn.rect.h), 0);
    for (const rn of laid) {
      children.push(translateY(rn, crossOffset(resolveAlignY(rn.node, ctx.device), rowH, rn.rect.h)));
    }
    y += rowH + gap;
  }
  return { children, contentH: y - gap - cy };
}

// ─── Width resolution ────────────────────────────────────────────────────────

function widthSpec(node: Node, device: Device): WidthSpec {
  const w = node.width === undefined ? undefined : resolve(node.width, device);
  if (w === undefined) {
    return node.kind === 'el' ? { mode: 'shrink' } : { mode: 'fill', weight: 1 };
  }
  switch (w.kind) {
    case 'px':
      return { mode: 'px', value: w.value };
    case 'fill':
      return { mode: 'fill', weight: 1 };
    case 'fillPortion':
      return { mode: 'fill', weight: w.n };
    case 'shrink':
      return { mode: 'shrink' };
    default:
      return assertNever(w);
  }
}

// Cross-axis (horizontal) width for a column/grid child: fill takes W, px is
// clamped (with overflow warning), shrink measures its content.
function crossAxisWidth(child: Node, W: number, ctx: Ctx): number {
  const spec = widthSpec(child, ctx.device);
  if (spec.mode === 'fill') return W;
  if (spec.mode === 'px') {
    if (spec.value > W) ctx.warnings.push({ code: 'overflow-x', nodeId: child.id });
    return Math.min(spec.value, W);
  }
  return Math.min(intrinsicWidth(child, W, ctx), W);
}

// Intrinsic (fit-content) width, capped by maxW. Recurses through containers.
function intrinsicWidth(node: Node, maxW: number, ctx: Ctx): number {
  switch (node.kind) {
    case 'el':
      return elIntrinsicWidth(node, maxW, ctx);
    case 'row': {
      const kids = visibleChildren(node, ctx.device);
      const gap = spacingOf(node, ctx.device);
      const sum =
        kids.reduce((acc, k) => acc + intrinsicWidth(k, maxW, ctx), 0) +
        gap * Math.max(0, kids.length - 1);
      return Math.min(sum, maxW);
    }
    case 'column':
    case 'section': {
      const kids = visibleChildren(node, ctx.device);
      const max = kids.reduce((acc, k) => Math.max(acc, intrinsicWidth(k, maxW, ctx)), 0);
      return Math.min(max, maxW);
    }
    case 'grid':
      return maxW;
    default:
      return assertNever(node);
  }
}

function elIntrinsicWidth(node: Extract<Node, { kind: 'el' }>, maxW: number, ctx: Ctx): number {
  const c = node.content;
  if (c === undefined) return 0;
  switch (c.kind) {
    case 'text':
      return Math.min(intrinsicTextWidth(c.text, entryFor(c.level, ctx)), maxW);
    case 'media':
      return Math.min(DEFAULT_MEDIA_INTRINSIC_WIDTH, maxW);
    case 'control':
      return Math.min(intrinsicControlWidth(c.control, c.label, entryFor('body', ctx)), maxW);
    default:
      return assertNever(c);
  }
}

// ─── Heights ─────────────────────────────────────────────────────────────────

function elContentHeight(node: Extract<Node, { kind: 'el' }>, width: number, ctx: Ctx): number {
  const c = node.content;
  if (c === undefined) return 0;
  switch (c.kind) {
    case 'text':
      return textHeight(c.text, entryFor(c.level, ctx), width);
    case 'media':
      return mediaHeight(c.aspect, width);
    case 'control':
      return CONTROL_HEIGHT[c.control];
    default:
      return assertNever(c);
  }
}

// A page is vertically unbounded, so height: fill degrades to shrink + warning.
function applyHeightConstraint(node: Node, contentBasedH: number, ctx: Ctx): number {
  const hc = node.height === undefined ? undefined : resolve(node.height, ctx.device);
  if (hc === undefined) return contentBasedH;
  switch (hc.kind) {
    case 'px':
      return hc.value;
    case 'shrink':
      return contentBasedH;
    case 'fill':
    case 'fillPortion':
      ctx.warnings.push({ code: 'fill-in-unbounded', nodeId: node.id });
      return contentBasedH;
    default:
      return assertNever(hc);
  }
}

// ─── Small helpers ───────────────────────────────────────────────────────────

function isVisible(node: Node, device: Device): boolean {
  return node.visible === undefined ? true : resolve(node.visible, device);
}

function visibleChildren(node: Container, device: Device): Node[] {
  return node.children.filter((c) => isVisible(c, device));
}

function spacingOf(node: Node, device: Device): number {
  return 'spacing' in node && node.spacing !== undefined ? resolve(node.spacing, device) : 0;
}

function gridGap(node: Node, device: Device): number {
  return 'gap' in node && node.gap !== undefined ? resolve(node.gap, device) : 0;
}

function resolveAlignX(node: Node, device: Device): AlignX {
  return node.alignX === undefined ? 'left' : resolve(node.alignX, device);
}

function resolveAlignY(node: Node, device: Device): AlignY {
  return node.alignY === undefined ? 'top' : resolve(node.alignY, device);
}

interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

function resolvePadding(node: Node, device: Device): Insets {
  if (node.padding === undefined) return { top: 0, right: 0, bottom: 0, left: 0 };
  const p: Padding = resolve(node.padding, device);
  if (typeof p === 'number') return { top: p, right: p, bottom: p, left: p };
  return { top: p.y, right: p.x, bottom: p.y, left: p.x };
}

function entryFor(level: TextLevel, ctx: Ctx): TypeScaleEntry {
  return ctx.scale[ctx.device][level];
}

// Offset to place a size-`extent` box inside `total` along the cross axis.
function crossOffset(align: AlignX | AlignY, total: number, extent: number): number {
  const leftover = Math.max(0, total - extent);
  if (align === 'centerX' || align === 'centerY') return Math.floor(leftover / 2);
  if (align === 'right' || align === 'bottom') return leftover;
  return 0;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

function translateX(n: ResolvedNode, dx: number): ResolvedNode {
  if (dx === 0) return n;
  return {
    node: n.node,
    rect: { ...n.rect, x: n.rect.x + dx },
    children: n.children.map((c) => translateX(c, dx)),
  };
}

function translateY(n: ResolvedNode, dy: number): ResolvedNode {
  if (dy === 0) return n;
  return {
    node: n.node,
    rect: { ...n.rect, y: n.rect.y + dy },
    children: n.children.map((c) => translateY(c, dy)),
  };
}

function flagZeroArea(
  node: Node,
  rect: { w: number; h: number },
  ctx: Ctx,
): void {
  const hasSubstance =
    node.kind === 'el'
      ? node.content !== undefined
      : visibleChildren(node, ctx.device).length > 0;
  if (hasSubstance && (rect.w <= 0 || rect.h <= 0)) {
    ctx.warnings.push({ code: 'zero-area', nodeId: node.id });
  }
}
