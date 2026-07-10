// @makeanything/dsl — the Zod schemas ARE the spec. Every engine type is a
// z.infer of a schema defined here (SPEC.md §3, §13). Only runtime dep: zod.

export { assertNever } from './assert.ts';
export { nodeId } from './brands.ts';
export type { NodeId, DocHash, EvalPromptId } from './brands.ts';

export { DEVICES, DEVICE_ORDER, responsive, resolve } from './responsive.ts';
export type { Device, Responsive } from './responsive.ts';

export {
  sizeSchema,
  spacingSchema,
  SPACING,
  paddingSchema,
  alignXSchema,
  alignYSchema,
  contentSchema,
  textLevelSchema,
  TEXT_LEVELS,
  layoutNodeSchema,
  sectionSchema,
  sectionRoleSchema,
  SECTION_ROLES,
  themeSchema,
  docSchema,
  parseDoc,
} from './schema.ts';
export type {
  Size,
  Spacing,
  Padding,
  AlignX,
  AlignY,
  Content,
  TextLevel,
  LayoutNode,
  Section,
  SectionRole,
  Theme,
  Doc,
  DocInput,
} from './schema.ts';

export { DEFAULT_TYPE_SCALE } from './typescale.ts';
export type { TypeScaleEntry } from './typescale.ts';

export { canonicalize } from './canonicalize.ts';
export { docJsonSchema } from './json-schema.ts';
