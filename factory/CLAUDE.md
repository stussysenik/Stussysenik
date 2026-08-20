# PROJECT_NAME — Unified Agent Contract (Claude, Gemini & Codex)

A PROJECT_DESCRIPTION. Read this first; it names the decided stack so you
don't re-derive ground truth every session.

## Shared agent entry points

`CLAUDE.md` is the project law — what must be true. `GEMINI.md` is the
Artisan-MTS agent mandate — how the agent operates, which tools it uses, and
the cognitive rules it follows. They are separate files; neither is a symlink
to the other. If they disagree, `CLAUDE.md` wins and `GEMINI.md` is the bug.

## Instruments

Three root entry points make the prose rules below machine-checkable:

- **`./tasks/state.json`** — machine state: wave, active change, gate records,
  next queue, parked items. Every session reads it first and writes to it last.
- **`./status.sh`** — the derived board, read from `state.json`: active change,
  next task, git state. Run it at session start; when it disagrees with an
  assumption, the board wins.
- **`./verify.sh`** — the cumulative binary-truth gate: vet, build, test.
  `--quick` skips tests for the edit loop; a done-claim requires the full
  run, exit 0. Delegates to per-subsystem `verify_*.sh` gates.
- **`./tasks/dispatcher.sh`** — reads state.json and prints the next actionable
  unit. Run this after `status.sh` to confirm what to work on.
- Every gate prints what it did NOT prove. A green run is a claim about exactly
  the listed layers, nothing more.

## Session types — never mixed

A session is exactly one of three lanes. Mixing them is how specs acquire
implementation bias and implementations acquire scope.

- **Scholar session** — study reference code, tools, papers, and UI research →
  write entries in `DOCS/READINGS.md`. No opinions without a source. No spec
  text. No implementation. Dispatched whenever a design decision would otherwise
  rest on confident vibes.
- **Teacher session** — brainstorm → converge → write ONE spec as an OpenSpec
  change (proposal, design, tasks). Zero implementation code. Every non-obvious
  claim cites a READINGS entry. Output is a new change under `openspec/changes/`.
- **Student session** — implement exactly one approved spec. If the spec is
  ambiguous, stop and flag it. Never improvise around a spec — ambiguity is a bug
  in the spec, fixed there, never patched around in code.

| Role | Output | Gate |
|------|--------|------|
| Scholar | `DOCS/READINGS.md` entries | source cited |
| Teacher | one OpenSpec change (proposal + design + tasks) | `openspec --strict` |
| Student | code that ticks the tasks | `verify.sh` green |

## Session start — do this before anything else

0. Identify your session type (Scholar / Teacher / Student). Read
   `DOCS/FACTORY.md` if this is your first session.
1. Run `./status.sh`, then `./tasks/dispatcher.sh` to confirm next action.
2. Run `./verify.sh --quick` if anything will be edited.
3. Read `openspec/changes/` for active work, or the root `README.md` for project
   shape.
4. Only the owner reorders the queue. If a task is owner-gated, stop and surface
   it.

## Canonical product — PROJECT_DESCRIPTION

[Describe what this project is, its unfair advantage, and its architecture.]

## Non-goals

- [List what this project does NOT build.]

## Canonical stack — LOCKED

| Concern | Ruling |
|---------|--------|
| Language | **PROJECT_LANGUAGE** |

## Docs layout

| Path | Purpose |
|------|---------|
| `CLAUDE.md` | This file — the law |
| `GEMINI.md` | Artisan-MTS agent mandate — tooling, cognition, operation |
| `DOCS/FACTORY.md` | Operating manual — how the law is executed |
| `DOCS/READINGS.md` | Scholar output — evidence for claims |
| `DOCS/DECISIONS.md` | Decision ledger — who decided what, when |
| `openspec/changes/` | Active specs |
| `openspec/AGENTS.md` | OpenSpec conventions |
| `tasks/state.json` | Machine state — wave, change, gates, queue, parked |
| `tasks/dispatcher.sh` | Next action resolver |
| `tasks/session.log` | Append-only session trace |
| `tasks/timeline.sh` | Unified timeline (session.log + git log) |
| `README.md` | User-facing docs |

## Naming convention

[Define project naming conventions.]

## Git policy

- One-line message. Label only. The diff tells the story.
- Commit boundaries: gate passed, task closed, bug fixed. Not every file saved.
- `--root` is the only flag that matters; everything else is convention.

## Where to look

- **Project shape:** root `README.md`
- **Factory state:** `tasks/state.json`, `tasks/dispatcher.sh`
- **Session history:** `tasks/session.log`, `tasks/timeline.sh`
- **OpenSpec conventions:** `openspec/AGENTS.md`
