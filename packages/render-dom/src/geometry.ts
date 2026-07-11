import { assertNever, resolve } from '@makeanything/dsl';
import type {
  AlignX,
  AlignY,
  Device,
  LayoutNode,
  Padding,
  Section,
  Size,
} from '@makeanything/dsl';

// Constraint → fluid CSS (SPEC §5.1). Each node yields one `.ma-<id>` rule whose
// declarations are computed per device, then diffed: mobile is the base, and only
// the properties that change appear inside the tablet/desktop breakpoint blocks.
//
// elm-ui semantics: `width`/`height` always name the horizontal/vertical extent
// regardless of parent orientation. So which CSS mechanism a size maps to depends
// on the parent's main axis — the same split the solver makes (SPEC §4):
//   • main-axis size  → flexbox `flex` (grows/shrinks along the parent's flow)
//   • cross-axis size → an explicit dimension + `align-self`
// Row/column/section/root parents lay children out with flexbox; grid parents
// place children into equal 1fr cells.

type Node = LayoutNode | Section;
type Decls = Record<string, string>;

// The layout context a node sits in. `section` and `root` distribute children
// exactly like a `column`, so they collapse to it when seen as a parent.
export type ParentKind = 'row' | 'column' | 'grid';

const DEVICES: readonly Device[] = ['mobile', 'tablet', 'desktop'];

export interface NodeCss {
  readonly id: string;
  readonly base: Decls; // mobile
  readonly tablet: Decls; // diff vs mobile
  readonly desktop: Decls; // diff vs tablet
}

// Walk the tree in source order, emitting one NodeCss per node.
export function collectNodeCss(sections: readonly Section[]): NodeCss[] {
  const out: NodeCss[] = [];
  for (const section of sections) visit(section, 'column', out);
  return out;
}

function visit(node: Node, parent: ParentKind, out: NodeCss[]): void {
  const byDevice = DEVICES.map((d) => geometry(node, parent, d));
  const [base, tablet, desktop] = byDevice as [Decls, Decls, Decls];
  out.push({ id: node.id, base, tablet: diff(base, tablet), desktop: diff(tablet, desktop) });

  if ('children' in node) {
    const childParent: ParentKind = node.kind === 'grid' ? 'grid' : node.kind === 'row' ? 'row' : 'column';
    for (const child of node.children) visit(child, childParent, out);
  }
}

// Keys of `next` whose value differs from `prev`. (A key present only in `prev`
// is left applied; that case is inert here because an invisible→visible flip
// re-emits the full visible rule, and every other property keeps a stable key
// set across devices.)
function diff(prev: Decls, next: Decls): Decls {
  const d: Decls = {};
  for (const [k, v] of Object.entries(next)) if (prev[k] !== v) d[k] = v;
  return d;
}

// ─── Per-device declarations for one node ────────────────────────────────────

function geometry(node: Node, parent: ParentKind, device: Device): Decls {
  if (!visible(node, device)) return { display: 'none' };

  const d: Decls = {};
  container(node, device, d);
  spacing(node, device, d);
  padding(node, device, d);
  place(node, parent, device, d);
  return d;
}

// The node's own display/flow when it is a container.
function container(node: Node, device: Device, d: Decls): void {
  switch (node.kind) {
    case 'row':
      d.display = 'flex';
      d['justify-content'] = mainAlign(alignX(node, device));
      break;
    case 'column':
    case 'section':
      d.display = 'flex';
      d['flex-direction'] = 'column';
      d['justify-content'] = mainAlign(alignY(node, device));
      break;
    case 'grid': {
      const cols = resolve(node.columns, device);
      d.display = 'grid';
      d['grid-template-columns'] = `repeat(${cols}, minmax(0, 1fr))`;
      break;
    }
    case 'el':
      break;
    default:
      assertNever(node);
  }
}

function spacing(node: Node, device: Device, d: Decls): void {
  if ('spacing' in node && node.spacing !== undefined) d.gap = px(resolve(node.spacing, device));
  else if ('gap' in node && node.gap !== undefined) d.gap = px(resolve(node.gap, device));
}

function padding(node: Node, device: Device, d: Decls): void {
  if (node.padding === undefined) return;
  const p: Padding = resolve(node.padding, device);
  d.padding = typeof p === 'number' ? px(p) : `${px(p.y)} ${px(p.x)}`;
}

// Position the node within its parent: main-axis sizing via `flex`, cross-axis
// via an explicit dimension + `align-self`. Grid parents place into a cell.
function place(node: Node, parent: ParentKind, device: Device, d: Decls): void {
  if (parent === 'grid') {
    gridItem(node, device, d);
    return;
  }
  const mainIsWidth = parent === 'row';
  const mainSize = size(mainIsWidth ? node.width : node.height, device);
  const crossSize = size(mainIsWidth ? node.height : node.width, device);
  const crossAlign = mainIsWidth ? crossFromY(alignY(node, device)) : crossFromX(alignX(node, device));

  Object.assign(d, mainDecls(mainSize, node.kind, mainIsWidth));
  Object.assign(d, crossDecls(crossSize, node.kind, mainIsWidth ? 'height' : 'width', crossAlign));
}

// Main axis: grow/shrink along the parent's flow.
function mainDecls(s: Size | undefined, kind: Node['kind'], mainIsWidth: boolean): Decls {
  const spec = s ?? defaultMain(kind, mainIsWidth);
  switch (spec.kind) {
    case 'fill':
      return grow(1, mainIsWidth);
    case 'fillPortion':
      return grow(spec.n, mainIsWidth);
    case 'px':
      return { flex: `0 0 ${px(spec.value)}` };
    case 'shrink':
      return { flex: '0 0 auto' };
    default:
      return assertNever(spec);
  }
}

function grow(n: number, mainIsWidth: boolean): Decls {
  return {
    'flex-grow': String(n),
    'flex-basis': '0',
    [mainIsWidth ? 'min-width' : 'min-height']: '0',
  };
}

// Cross axis: an explicit dimension, or stretch/align via align-self.
function crossDecls(
  s: Size | undefined,
  kind: Node['kind'],
  prop: 'width' | 'height',
  align: string,
): Decls {
  const spec = s ?? defaultCross(kind, prop);
  switch (spec.kind) {
    case 'fill':
    case 'fillPortion':
      return { 'align-self': 'stretch' };
    case 'px':
      return { [prop]: px(spec.value), 'align-self': align };
    case 'shrink':
      return { 'align-self': align };
    default:
      return assertNever(spec);
  }
}

// Grid child: fills its cell unless it asks for a fixed/intrinsic width.
function gridItem(node: Node, device: Device, d: Decls): void {
  const w = size(node.width, device);
  if (w?.kind === 'px') {
    d.width = px(w.value);
    d['justify-self'] = crossFromX(alignX(node, device));
  } else if (w?.kind === 'shrink') {
    d.width = 'max-content';
    d['justify-self'] = crossFromX(alignX(node, device));
  }
  d['align-self'] = crossFromY(alignY(node, device));
}

// Defaults mirror the solver (SPEC §4): a container fills its main axis, a leaf
// shrinks to content; height is always shrink (the page is vertically unbounded).
function defaultMain(kind: Node['kind'], mainIsWidth: boolean): Size {
  if (!mainIsWidth) return { kind: 'shrink' };
  return kind === 'el' ? { kind: 'shrink' } : { kind: 'fill' };
}

function defaultCross(kind: Node['kind'], prop: 'width' | 'height'): Size {
  if (prop === 'height') return { kind: 'shrink' };
  return kind === 'el' ? { kind: 'shrink' } : { kind: 'fill' };
}

// ─── Small resolvers ─────────────────────────────────────────────────────────

function size(r: Node['width'], device: Device): Size | undefined {
  return r === undefined ? undefined : resolve(r, device);
}

function visible(node: Node, device: Device): boolean {
  return node.visible === undefined ? true : resolve(node.visible, device);
}

function alignX(node: Node, device: Device): AlignX {
  return node.alignX === undefined ? 'left' : resolve(node.alignX, device);
}

function alignY(node: Node, device: Device): AlignY {
  return node.alignY === undefined ? 'top' : resolve(node.alignY, device);
}

function mainAlign(a: AlignX | AlignY): string {
  return a === 'centerX' || a === 'centerY' ? 'center' : a === 'right' || a === 'bottom' ? 'flex-end' : 'flex-start';
}

function crossFromX(a: AlignX): string {
  return a === 'centerX' ? 'center' : a === 'right' ? 'flex-end' : 'flex-start';
}

function crossFromY(a: AlignY): string {
  return a === 'centerY' ? 'center' : a === 'bottom' ? 'flex-end' : 'flex-start';
}

function px(n: number): string {
  return n === 0 ? '0' : `${n}px`;
}
