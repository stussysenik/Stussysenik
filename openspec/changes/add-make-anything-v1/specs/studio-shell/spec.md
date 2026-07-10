# studio-shell

The v1 studio UI in `apps/studio` (SvelteKit + shadcn-svelte). Disposable
chrome around the canvas. Full contract: SPEC.md §10. Related: `web-component`
(canvas), `datagraph-history`, `generation-pipeline`, `exemplar-library`.

## ADDED Requirements

### Requirement: Prompt-to-streaming-canvas flow
The studio SHALL provide a prompt box (submit via ⌘↵) that streams the
generation onto a canvas hosting the `<make-anything>` element (dogfooding the
brownfield embed), showing the skeleton filling in live with no spinner-based
loading state.

#### Scenario: Skeleton streams on canvas
- **WHEN** the user submits a prompt
- **THEN** sections appear on the canvas progressively as they stream, and the
  completed generation appears as a new history node

### Requirement: Device switching and node selection
The studio SHALL provide a mobile/tablet/desktop switcher re-rendering the
active document at the selected pre-baked device, and clicking any rendered
node SHALL select it (via `ma-node-click`), showing an accent outline and a
breadcrumb of its path (e.g. `section.hero > row > el`).

#### Scenario: Device switch preserves document
- **WHEN** the user switches from mobile to desktop
- **THEN** the same document re-renders with desktop-resolved overrides

### Requirement: History rail with rewind and branch
The studio SHALL render the DAG as a timeline with branch forks; each entry
shows author (model/user), intent excerpt, and time. Clicking a node SHALL move
HEAD (rewind); generating from a historical node SHALL create a visible branch.

#### Scenario: Branch from history
- **WHEN** the user selects an older node and generates
- **THEN** the rail shows a fork with both branches navigable

### Requirement: Manual section operations
The studio SHALL support four manual ops — move section up/down, delete
section, duplicate section, insert exemplar from a palette — each writing a
`manual-op` DAG node (author `user`) whose intent is the op JSON, proving the
two-author edit stream.

#### Scenario: Manual op recorded like a generation
- **WHEN** the user deletes a section
- **THEN** a new DAG node appears with author `user`, intent_kind `manual-op`,
  and a doc hash reflecting the removal

### Requirement: Mode toggle scoped to v1
The studio SHALL show a B&W / FULL-DESIGN toggle with FULL-DESIGN disabled
(marked as upcoming); B&W SHALL be the active mode.

#### Scenario: FULL-DESIGN gated
- **WHEN** the user hovers the FULL-DESIGN option
- **THEN** it is visibly disabled with an upcoming indicator
