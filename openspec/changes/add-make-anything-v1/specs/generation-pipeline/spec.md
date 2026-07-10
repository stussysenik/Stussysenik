# generation-pipeline

Prompt assembly → streaming structured generation → validate/repair → DAG
write. Full contract: SPEC.md §9. Related: `layout-dsl` (grammar),
`exemplar-library` (few-shot), `datagraph-history` (persistence).

## ADDED Requirements

### Requirement: Schema-constrained streaming generation
Generation SHALL call Cerebras (Gemma 4 31B; exact model id verified against
the live catalog, not hardcoded blind) via AI SDK `streamObject` with the JSON
Schema from `docJsonSchema()` as the decoding constraint. The contract SHALL be
full-document-per-turn for both create and edit, streamed so partial trees are
renderable as they arrive.

#### Scenario: Partial tree renders during stream
- **WHEN** a generation is mid-stream with two of five sections received
- **THEN** the studio canvas renders those two sections as a valid skeleton

### Requirement: Mock provider for keyless development
With `MA_MOCK=1` (or no `CEREBRAS_API_KEY`), the pipeline SHALL stream a
deterministic fixture document through the identical code path, unblocking all
UI development and tests.

#### Scenario: Mock streams through real pipeline
- **WHEN** the studio generates with `MA_MOCK=1`
- **THEN** a fixture doc streams, validates, and lands in the DAG exactly as a
  live generation would

### Requirement: Ordered prompt assembly from versioned files
The prompt SHALL be assembled in order: design doctrine, vocabulary crib,
retrieved exemplars (`retrieve(roleHint, styleHints, 3)`), current document
plus preserve-ids instruction (edits only), then the user's intent verbatim.
Prompt text SHALL live in versioned files (`prompts/*.md`), never inline
strings.

#### Scenario: Edit prompt carries current doc and id contract
- **WHEN** the user requests an edit to an existing document
- **THEN** the assembled prompt contains the current doc JSON and the
  instruction to preserve untouched section ids

### Requirement: Bounded repair loop with honest failure
If the final document fails validation, the pipeline SHALL retry exactly once
with the ZodError summary appended; on second failure it SHALL surface the
error in the UI and record the failure (failures are eval data). Maximum two
attempts total.

#### Scenario: Second failure surfaces
- **WHEN** both generation attempts produce invalid documents
- **THEN** the user sees an honest failure state and the failure is logged;
  nothing is written to `docs`

### Requirement: Stable section ids verified by diff
After an edit generation, the pipeline SHALL diff old→new by section id and
mark sections with unchanged ids and unchanged canonical JSON as untouched —
a soft contract verified, not trusted.

#### Scenario: Untouched sections identified
- **WHEN** an edit changes only the pricing section
- **THEN** the diff marks all other sections untouched by id + content equality
