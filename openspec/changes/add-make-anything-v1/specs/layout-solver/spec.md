# layout-solver

Deterministic constraint resolution in `@makeanything/solver`. Full contract:
SPEC.md §4. Related: `layout-dsl` (input model), `eval-harness` (consumes
warnings and rects).

## ADDED Requirements

### Requirement: Pure deterministic solve
`solve(doc, device)` SHALL be a pure function with zero runtime dependencies
and no DOM access, returning a tree mirroring the document where every node
gains integer `{x, y, w, h}` in device coordinates, plus a list of warnings.
Identical inputs SHALL produce deep-equal outputs across runs.

#### Scenario: Determinism
- **WHEN** the same document and device are solved twice
- **THEN** the resolved trees are deep-equal

### Requirement: elm-ui distribution semantics
Row width distribution SHALL allocate fixed `px` first, then `shrink` by content
measurement, then divide remaining width minus spacing gaps across `fill`/
`fillPortion` children proportionally to weight. Grids SHALL flow children
row-major with equal column widths and row height equal to the tallest cell.

#### Scenario: fillPortion proportions
- **WHEN** a 1000px-wide row with zero spacing contains children with
  fillPortion 1 and fillPortion 3
- **THEN** their resolved widths are 250 and 750

### Requirement: Warnings as values, never throws
Constraint pathologies SHALL never throw or produce negative sizes. When fixed
plus shrink widths exceed available space the solver SHALL clamp proportionally
and emit an `overflow-x` warning naming the node id; `height: fill` inside an
unbounded column SHALL resolve as shrink with a warning.

#### Scenario: Overflow clamped and reported
- **WHEN** a row's fixed-width children sum beyond the device width
- **THEN** solve returns clamped non-negative widths and an `overflow-x`
  warning carrying that row's node id

### Requirement: Deterministic content measurement
Text SHALL be measured by the documented heuristic (average character width
0.52 × fontSize, wrap at available width, height = lines × fontSize ×
lineHeight) using the shared `DEFAULT_TYPE_SCALE`; media height SHALL derive
from the declared aspect ratio. The measurement module SHALL be isolated and
replaceable.

#### Scenario: Text wraps deterministically
- **WHEN** a text leaf's heuristic width exceeds its available width
- **THEN** the resolved height reflects the computed line count, identically
  across runs
