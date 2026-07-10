import { z } from 'zod';
import { nodeId } from './brands.ts';
import { responsive } from './responsive.ts';
import type { Responsive } from './responsive.ts';

// ─── Sizes & spacing (SPEC §3.3) ────────────────────────────────────────────

export const sizeSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('px'), value: z.int().min(1).max(1440) }),
  z.strictObject({ kind: z.literal('fill') }),
  z.strictObject({ kind: z.literal('fillPortion'), n: z.int().min(1).max(12) }),
  z.strictObject({ kind: z.literal('shrink') }),
]);
export type Size = z.infer<typeof sizeSchema>;

// Spacing comes from a fixed scale — never a free integer (closed vocabulary).
export const SPACING = [0, 4, 8, 12, 16, 24, 32, 48, 64, 96, 128] as const;
export type Spacing = (typeof SPACING)[number];

export const spacingSchema = z.union([
  z.literal(0),
  z.literal(4),
  z.literal(8),
  z.literal(12),
  z.literal(16),
  z.literal(24),
  z.literal(32),
  z.literal(48),
  z.literal(64),
  z.literal(96),
  z.literal(128),
]);

export const paddingSchema = z.union([
  spacingSchema,
  z.strictObject({ x: spacingSchema, y: spacingSchema }),
]);
export type Padding = z.infer<typeof paddingSchema>;

export const alignXSchema = z.enum(['left', 'centerX', 'right']);
export type AlignX = z.infer<typeof alignXSchema>;
export const alignYSchema = z.enum(['top', 'centerY', 'bottom']);
export type AlignY = z.infer<typeof alignYSchema>;

// ─── Content (SPEC §3.5) ─────────────────────────────────────────────────────

export const TEXT_LEVELS = [
  'display',
  'h1',
  'h2',
  'h3',
  'body',
  'small',
  'caption',
] as const;
export const textLevelSchema = z.enum(TEXT_LEVELS);
export type TextLevel = z.infer<typeof textLevelSchema>;

export const contentSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('text'), text: z.string().min(1), level: textLevelSchema }),
  z.strictObject({
    kind: z.literal('media'),
    media: z.enum(['image', 'video', 'icon', 'logo', 'avatar']),
    aspect: z.enum(['1:1', '4:3', '16:9', '3:4', '21:9']).optional(),
  }),
  z.strictObject({
    kind: z.literal('control'),
    control: z.enum(['button', 'input', 'select', 'checkbox']),
    label: z.string().min(1),
  }),
]);
export type Content = z.infer<typeof contentSchema>;

// ─── Layout nodes (SPEC §3.4) ────────────────────────────────────────────────

// Fields shared by every node. `Common` from the spec. Optional fields default
// downstream (fill for containers, shrink for leaves) — never as illegal-state
// encodings.
const commonShape = {
  id: nodeId,
  width: responsive(sizeSchema).optional(),
  height: responsive(sizeSchema).optional(),
  padding: responsive(paddingSchema).optional(),
  alignX: responsive(alignXSchema).optional(),
  alignY: responsive(alignYSchema).optional(),
  visible: responsive(z.boolean()).optional(),
};

const spacingResponsive = responsive(spacingSchema);
const commonObject = z.strictObject(commonShape);
type CommonFields = z.infer<typeof commonObject>;

// TypeScript cannot infer a recursive type from a value without a seed. This
// single hand-written union is that seed — but its fields are all schema-derived
// (CommonFields via z.infer, Content/Spacing from their schemas), and the
// `z.ZodType<LayoutNode>` annotation below forces the schema and this type to
// agree at compile time. Drift is a type error, not a silent bug (SPEC §13.1).
export type LayoutNode =
  | (CommonFields & { kind: 'el'; content?: Content })
  | (CommonFields & { kind: 'row'; spacing?: Responsive<Spacing>; children: LayoutNode[] })
  | (CommonFields & {
      kind: 'column';
      spacing?: Responsive<Spacing>;
      children: LayoutNode[];
    })
  | (CommonFields & {
      kind: 'grid';
      columns: Responsive<number>;
      gap?: Responsive<Spacing>;
      children: LayoutNode[];
    });

const elSchema = z.strictObject({
  ...commonShape,
  kind: z.literal('el'),
  content: contentSchema.optional(),
});
const rowSchema = z.strictObject({
  ...commonShape,
  kind: z.literal('row'),
  spacing: spacingResponsive.optional(),
  get children() {
    return z.array(layoutNodeSchema);
  },
});
const columnSchema = z.strictObject({
  ...commonShape,
  kind: z.literal('column'),
  spacing: spacingResponsive.optional(),
  get children() {
    return z.array(layoutNodeSchema);
  },
});
const gridSchema = z.strictObject({
  ...commonShape,
  kind: z.literal('grid'),
  columns: responsive(z.int().min(1).max(6)),
  gap: spacingResponsive.optional(),
  get children() {
    return z.array(layoutNodeSchema);
  },
});

export const layoutNodeSchema: z.ZodType<LayoutNode> = z.discriminatedUnion('kind', [
  elSchema,
  rowSchema,
  columnSchema,
  gridSchema,
]);

// ─── Sections & document (SPEC §3.4, §3.6) ───────────────────────────────────

export const SECTION_ROLES = [
  'nav',
  'hero',
  'features',
  'gallery',
  'testimonials',
  'pricing',
  'faq',
  'cta',
  'footer',
  'content',
  'form',
  'custom',
] as const;
export const sectionRoleSchema = z.enum(SECTION_ROLES);
export type SectionRole = z.infer<typeof sectionRoleSchema>;

// Sections never nest — their children are layout nodes, not sections.
export const sectionSchema = z.strictObject({
  ...commonShape,
  kind: z.literal('section'),
  role: sectionRoleSchema,
  children: z.array(layoutNodeSchema),
});
export type Section = z.infer<typeof sectionSchema>;

// ─── Theme (SPEC §3.7) — slots fixed, values free. Absent in B&W mode. ───────

const colorSchema = z
  .string()
  .regex(/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/, 'Color must be a hex string');
const paletteKeySchema = z.enum([
  'bg',
  'surface',
  'text',
  'muted',
  'accent',
  'accentText',
]);
const radiusKeySchema = z.enum(['sm', 'md', 'lg']);

export const themeSchema = z.strictObject({
  palette: z.strictObject({
    bg: colorSchema,
    surface: colorSchema,
    text: colorSchema,
    muted: colorSchema,
    accent: colorSchema,
    accentText: colorSchema,
  }),
  fonts: z.strictObject({ heading: z.string(), body: z.string() }),
  typeScale: z.record(
    textLevelSchema,
    z.strictObject({ size: z.number().positive(), lineHeight: z.number().positive(), weight: z.int() }),
  ),
  radius: z.strictObject({ sm: z.number(), md: z.number(), lg: z.number() }),
  assignments: z
    .record(
      z.string(),
      z.strictObject({
        bg: paletteKeySchema.optional(),
        text: paletteKeySchema.optional(),
        radius: radiusKeySchema.optional(),
      }),
    )
    .optional(),
});
export type Theme = z.infer<typeof themeSchema>;

// Document = ordered sections (SPEC §3.6).
export const docSchema = z.strictObject({
  version: z.literal(1),
  title: z.string().min(1),
  sections: z.array(sectionSchema),
  theme: themeSchema.optional(),
});
export type Doc = z.infer<typeof docSchema>;
export type DocInput = z.input<typeof docSchema>;

// Boundary validation (SPEC §3). Throws ZodError on an invalid document; past
// this boundary every function is total.
export function parseDoc(input: unknown): Doc {
  return docSchema.parse(input);
}
