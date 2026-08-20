# factory — Agent-Driven Project Scaffolding

A reusable project factory pattern extracted from production projects.

## What this is

A disciplined, machine-checkable project structure for agent-driven development.
Three session types (Scholar/Teacher/Student), state-machine dispatch via
`tasks/state.json`, cumulative binary-truth gates via `verify.sh`,
spec-driven development via `@fission-ai/openspec`.

## Usage

```sh
cp -r factory /path/to/new-project
cd /path/to/new-project
# Edit CLAUDE.md, GEMINI.md, DOCS/FACTORY.md with your project's specifics
# Initialize openspec: openspec init
# Start your first change: openspec changes:new <change-id>
```

## Structure

```
PROJECT/
├── CLAUDE.md              # The law — project canon, stack, session protocol
├── GEMINI.md              # Artisan-MTS agent mandate — tooling, cognition, operation
├── DOCS/
│   ├── FACTORY.md         # Operating manual — roles, loop, records
│   ├── DECISIONS.md       # Decision ledger — who decided what, when
│   └── READINGS.md        # Scholar evidence — every claim cites a source
├── tasks/
│   ├── state.json         # Machine state — wave, change, gates, next, parked
│   ├── dispatcher.sh      # Reads state.json, prints next actionable unit
│   ├── session.log        # Append-only session trace (one line per session)
│   └── timeline.sh        # Unified timeline (session.log + git log)
├── openspec/
│   ├── config.yaml        # @fission-ai/openspec config
│   └── AGENTS.md          # OpenSpec conventions
├── status.sh              # Derived board from state.json
└── verify.sh              # Cumulative binary-truth gate
```

## Principles

- **CLAUDE.md is the law; GEMINI.md is the agent mandate.** They are separate
  files, never symlinks. If they disagree, CLAUDE.md wins.
- **State is stored, never derived from git.** `tasks/state.json` carries wave,
  change, gate records, next queue, and parked items. `status.sh` reads it.
- **Gates print what they did NOT prove.** A green run is a claim about exactly
  the listed layers, nothing more.
- **Spec-driven.** Changes live in `openspec/changes/<id>/` with proposal, design,
  tasks, and specs. Nothing ships without a verified spec.
- **Three session types, never mixed:** Scholar studies, Teacher specs,
  Student implements.

## Origin

Extracted from [valoric](https://github.com/stussysenik/valoric) and
[heft](https://github.com/stussysenik/heft). The pattern emerged organically
across two production projects and is encoded here as reusable scaffolding.
