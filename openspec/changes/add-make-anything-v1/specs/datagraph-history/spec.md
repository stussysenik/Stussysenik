# datagraph-history

Append-only SQLite DAG in `apps/studio` — infinite rewind and the training-data
flywheel. Full contract: SPEC.md §8. Related: `layout-dsl` (validation),
`generation-pipeline`, `studio-shell`.

## ADDED Requirements

### Requirement: Append-only content-addressed history
Every document state SHALL be stored content-addressed
(`sha256(canonicalize(doc))`) and every change (model generation or user edit)
SHALL append a node `{ id, project_id, parent_id, author: model|user,
intent_kind, intent verbatim, doc_hash, created_at }`. Rows in `nodes` and
`docs` SHALL never be updated or deleted; only `projects.head_node_id` moves.
No document SHALL be written without passing `parseDoc`.

#### Scenario: Identical states dedupe
- **WHEN** two different nodes produce semantically identical documents
- **THEN** both reference the same `docs.hash` row

#### Scenario: Invalid document never persisted
- **WHEN** a generation result fails schema validation after the repair loop
- **THEN** no `docs` row is written for it

### Requirement: Rewind and branching
Setting HEAD to any ancestor node SHALL restore that exact document state
(rewind). Creating a new node whose parent is any historical node SHALL fork a
branch; all branches SHALL remain visible and re-enterable.

#### Scenario: Rewind then branch
- **WHEN** the user rewinds HEAD two nodes back and generates again
- **THEN** a new node is appended with the historical node as parent, and the
  original two descendant nodes remain queryable

#### Scenario: History survives restart
- **WHEN** the studio process restarts
- **THEN** the full DAG and HEAD position are intact from the SQLite file

### Requirement: Keystroke sidecar at event grain
Fine-grained interaction traces (e.g. prompt-box editing) SHALL be recorded in
an `events` table attached to the DAG node they produced, keeping the DAG
itself at semantic grain.

#### Scenario: Events attach to their node
- **WHEN** a prompt is typed, revised, and submitted
- **THEN** the resulting node has ordered `events` rows and the DAG gains
  exactly one node
