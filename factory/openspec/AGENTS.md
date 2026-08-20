# OpenSpec Conventions — PROJECT_NAME

This folder IS the task queue (owner ruling). Repo contract: `/CLAUDE.md` (root).
This file governs how changes are written and executed here. Teacher devises
changes; Student attacks tasks — the split only works if every change is
executable without re-deriving intent.

## Product doctrine

[Describe the core doctrine — the moat, non-negotiables, and key design decisions.]

## Change anatomy

```
openspec/changes/<verb-led-id>/
  proposal.md   # Why / What Changes / Capabilities / Footprint estimate / Non-goals
  design.md     # only when architecture needs trade-off discussion
  tasks.md      # phased checkboxes; the executor's contract
  specs/<capability>/spec.md  # ## ADDED|MODIFIED|REMOVED Requirements, >=1 Scenario: each
```

- **Footprint estimate** is required in proposals. Grounded numbers beat adjectives.
- Validate before sharing: `openspec validate <id> --strict --no-interactive`.

## Execution discipline

- Every `tasks.md` declares phase dependencies at the top.
- **Binary truth**: no box ticks without terminal-verified evidence.
- Sequencing authority: `status.sh` board -> the most recently touched change is
  the queue head -> everything else is backlog.

## Non-negotiables

[Define project-specific non-negotiables, e.g., language choice, architecture constraints.]
