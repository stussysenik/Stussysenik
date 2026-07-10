# exemplar-library

Curated DSL fragments in `@makeanything/exemplars` — the taste corpus. Full
contract: SPEC.md §7. Related: `layout-dsl`, `generation-pipeline`,
`studio-shell`.

## ADDED Requirements

### Requirement: Curated, validated exemplar corpus
The package SHALL ship at least 25 hand-transcribed section fragments covering
all twelve section roles across at least two aesthetics (e.g. saas-clean,
editorial, brutalist), each shaped as `{ id, role, styleTags, description,
fragment }`. Fragments SHALL contain only original dummy content (structure
transcribed from studied references; never copied assets or copy). A package
test SHALL enforce that every fragment parses and solves warning-free at all
three devices.

#### Scenario: Corpus completeness and validity
- **WHEN** the exemplar package test suite runs
- **THEN** it verifies ≥ 25 exemplars, every role represented, and every
  fragment solving with zero warnings on mobile, tablet, and desktop

### Requirement: Tag-based retrieval
The package SHALL export `retrieve(role, styleHints, k)` returning the top-k
exemplars by simple tag/keyword scoring (no embeddings), preferring role
matches over style matches.

#### Scenario: Role match outranks style match
- **WHEN** retrieval is called with role `pricing` and hint `editorial`
- **THEN** pricing-role exemplars rank ahead of non-pricing editorial ones
