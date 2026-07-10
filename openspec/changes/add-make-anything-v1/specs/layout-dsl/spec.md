# layout-dsl

Closed layout vocabulary with elm-ui semantics, specified as Zod schemas in
`@makeanything/dsl`. Full contract: SPEC.md §3.

## ADDED Requirements

### Requirement: Zod schema is the single source of truth
The package SHALL define the entire document model as Zod schemas; every
exported TypeScript type SHALL be derived via `z.infer`. The package SHALL
export `docJsonSchema()` producing a JSON Schema accepted by the Cerebras
structured-outputs API, and `parseDoc(unknown)` for boundary validation. The
only runtime dependency SHALL be `zod`.

#### Scenario: Valid document parses
- **WHEN** a JSON value conforming to the document model is passed to `parseDoc`
- **THEN** it returns a typed `Doc` equal in content to the input

#### Scenario: Illegal document rejected
- **WHEN** a document contains a nested section, an unknown node kind, or a
  spacing value outside the fixed scale
- **THEN** `parseDoc` throws a ZodError identifying the offending path

#### Scenario: JSON-schema round-trip
- **WHEN** any fixture document is validated against `docJsonSchema()` with a
  standard JSON-schema validator
- **THEN** validation passes

### Requirement: Closed vocabulary with fixed devices and spacing scale
The DSL SHALL expose exactly three fixed devices (mobile 390, tablet 834,
desktop 1440), sizes as a discriminated union (`px` 1..1440, `fill`,
`fillPortion` 1..12, `shrink`), spacing values restricted to the scale
[0,4,8,12,16,24,32,48,64,96,128], node kinds `section | row | column | grid |
el`, twelve section roles, and content kinds `text | media | control`. The
layout layer SHALL NOT admit any color, font, shadow, radius, or free-form CSS.

#### Scenario: No style leakage in layout layer
- **WHEN** a document places a color or CSS string on a layout node
- **THEN** `parseDoc` rejects it

#### Scenario: Sections do not nest
- **WHEN** a `section` node appears among the children of any node
- **THEN** `parseDoc` rejects the document

### Requirement: Mobile-first responsive cascade
Any responsive value SHALL be either a plain base value or
`{ base, tablet?, desktop? }`. The package SHALL export a single
`resolve(responsive, device)` implementing the cascade (desktop → desktop ??
tablet ?? base; tablet → tablet ?? base; mobile → base). All consumers SHALL
use this function rather than re-implementing the cascade.

#### Scenario: Cascade fallback
- **WHEN** `{ base: 1, desktop: 3 }` is resolved for tablet
- **THEN** the result is 1, and for desktop the result is 3

### Requirement: Canonical serialization for content addressing
The package SHALL export `canonicalize(doc)` producing deterministic JSON
(sorted object keys, no insignificant whitespace) such that semantically equal
documents yield byte-identical strings.

#### Scenario: Key order invariance
- **WHEN** two documents differ only in JSON key order
- **THEN** `canonicalize` returns identical strings for both

### Requirement: Theme layer defined with fixed slots
The schema SHALL define an optional `theme` layer (palette of six named slots,
two font slots, type scale, radius scale, per-node token assignments) whose
slots are fixed by the schema while values are free. A document without a theme
SHALL be valid (B&W mode).

#### Scenario: Theme-less document is valid
- **WHEN** a document omits `theme`
- **THEN** `parseDoc` accepts it

#### Scenario: Invented token slot rejected
- **WHEN** a theme assignment references a token slot not defined by the schema
- **THEN** `parseDoc` rejects the document
