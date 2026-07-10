# eval-harness

The reliability gate in `apps/eval` — golden prompts, layered scoring, and the
future RL reward functions. Full contract: SPEC.md §12. Related: `layout-dsl`,
`layout-solver`, `generation-pipeline`.

## ADDED Requirements

### Requirement: Golden-prompt layered scoreboard
`pnpm eval` SHALL run a golden set (~50 prompts spanning the twelve roles and
full-page mixes, terse to gnarly) against the mock or live provider and report
a scoreboard per layer per role: layer 1 parse rate (`parseDoc`), layer 2 solve
rate (zero warnings at all three devices), layer 3 discipline lints, plus a
delta against a committed `baseline.json`.

#### Scenario: Scoreboard with baseline delta
- **WHEN** `pnpm eval` completes on the golden set
- **THEN** it prints per-layer, per-role rates and the change versus the
  committed baseline

### Requirement: Discipline lints as pure importable functions
Layer 3 lints SHALL be pure functions over the document and resolved tree —
including: ≥ 3 distinct spacing values per page, type hierarchy present, every
section non-empty, tree depth ≤ 6, alignment consistency within rows, grid
children ≥ columns, and real copy (no lorem/placeholder-ese) — importable
independently of the CLI so they can later serve as RL reward functions.

#### Scenario: Lints run without the CLI
- **WHEN** a lint function is imported and applied to a fixture doc + solve
- **THEN** it returns a deterministic pass/fail result with the failing node ids

### Requirement: Optional vision judge
Layer 4 SHALL exist behind a `--judge` flag (off by default): render the B&W
export at the three widths to PNGs and score 1–10 against a written rubric
using a configurable judge model.

#### Scenario: Judge off by default
- **WHEN** `pnpm eval` runs without `--judge`
- **THEN** layers 1–3 complete with no screenshot or judge-model calls

### Requirement: Reliability targets gate the v1 hill
The harness SHALL treat parse ≥ 98%, solve ≥ 95%, lints ≥ 85% on the golden set
with the live model as the definition of "reliable B&W generation" and report
pass/fail against those targets.

#### Scenario: Targets reported
- **WHEN** an eval run finishes
- **THEN** the summary states each target and whether the run meets it
