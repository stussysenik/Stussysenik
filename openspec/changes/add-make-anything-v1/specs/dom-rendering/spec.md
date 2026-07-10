# dom-rendering

Constraint → standards-CSS mapping and parametric B&W mode in
`@makeanything/render-dom`. Full contract: SPEC.md §5. Related: `layout-dsl`,
`web-component`, `baked-export`.

## ADDED Requirements

### Requirement: Constraints map to fluid standard CSS
`renderDoc(doc, opts)` SHALL return `{ html, css }` mapping the vocabulary
directly to flexbox/grid (`fill`/`fillPortion n` → `flex-grow: n; flex-basis: 0;
min-width: 0`; `px` → fixed basis; `shrink` → auto; spacing → `gap`), with zero
runtime dependencies. Responsive overrides SHALL compile to exactly two media
queries: `min-width: 640px` (tablet band) and `min-width: 1152px` (desktop
band). Output SHALL be plain readable CSS — no utility frameworks, no inline
style attributes for layout.

#### Scenario: Responsive grid columns compile to media queries
- **WHEN** a grid declares `columns: { base: 1, tablet: 2, desktop: 3 }`
- **THEN** the css contains `repeat(1, 1fr)` unqualified, `repeat(2, 1fr)`
  under `min-width: 640px`, and `repeat(3, 1fr)` under `min-width: 1152px`

#### Scenario: Document order preserved
- **WHEN** a document with N sections is rendered
- **THEN** the html contains N section elements in document order, each
  carrying a class derived from its node id

### Requirement: Parametric B&W outline mode
Rendering a theme-less document with a B&W config SHALL produce outline-only
output governed by parameters (outlineWidth default 1, showRoleLabels default
true, textMode default `real`, mediaGlyph default `slash`, ink/paper defaults
#111/#fff): 1px outlines on section and container boxes, text rendered as real
text at `DEFAULT_TYPE_SCALE`, media as aspect-preserving slashed boxes,
controls as labeled outlines, section role rendered as a corner label, and no
fills or colors beyond ink on paper.

#### Scenario: Defaults render real text and role labels
- **WHEN** a hero section with a headline is rendered with the default B&W config
- **THEN** the output contains the actual headline text and a `hero` role label

#### Scenario: Config parameters take effect
- **WHEN** the same document is rendered with `textMode: 'bars'` and
  `showRoleLabels: false`
- **THEN** the output contains no role labels and represents text as bars
