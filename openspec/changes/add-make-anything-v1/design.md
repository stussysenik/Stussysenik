# Design: add-make-anything-v1

## Context

Greenfield repo. The complete, decision-locked technical specification lives in
**`SPEC.md` at repo root** — it was produced through a full product interview and
is written as the implementation brief for the implementing agent (Opus 4.8).
This design doc records the architectural decisions and their rationale; SPEC.md
carries the precise contracts (schemas, algorithms, SQL, milestone acceptance
criteria). Where this doc and SPEC.md ever disagree, SPEC.md wins.

## Goals / Non-Goals

**Goals:**
- Reliable B&W layout/section generation across mobile 390 / tablet 834 /
  desktop 1440, streamed live, measured by an eval harness (parse ≥ 98%,
  solve ≥ 95%, lints ≥ 85% on the golden set).
- Engine that outlives frameworks: zero-dep TS packages + native custom element,
  plain standards CSS output, view-source-clean export.
- Append-only datagraph from day one — rewind/branch UX now, RL flywheel later.

**Non-Goals (v1):**
- FULL-DESIGN theme generation, screenshot input, canvas/SDF painter, full
  drag-n-drop, multi-user/Convex, RL training, animations, interactivity inside
  generated artifacts. (Defined as future in SPEC.md §15; do not preclude.)

## Decisions

1. **elm-ui semantics, not Elm.** JSON DSL specified in Zod; no Elm compiler in
   the loop. Alternatives: real Elm + elm-ui (slow toolchain, LLM emits
   syntactically fragile source), raw HTML/CSS (the open-world failure this
   project exists to escape). Zod schema is the single source of truth: engine
   types (`z.infer`), decoder grammar (JSON Schema → Cerebras structured
   outputs), and datagraph validation.
2. **Closed vocabulary, deliberate growth.** No CSS escape hatch, ever. Spacing
   from a fixed scale; keywords sourced from elm-ui/CSS-spec terminology.
   Expressiveness gaps are met by adding primitives with defined cross-device
   semantics (e.g. `inFront` later), never by leaking CSS.
3. **Two-layer document.** Layout tree (structure only) + optional token theme.
   B&W mode = bare tree through a parametric outline config; FULL-DESIGN = a
   later style-only pass. Keeps layout/design quality separable for eval and RL.
4. **One tree, mobile-first per-node overrides** (`Responsive<T>`), resolved by a
   single shared cascade function. Alternative (three trees) triples cost and
   breaks single-spine history.
5. **Solver vs DOM renderer division.** Pure `solve()` produces exact rects for
   lints/eval/future canvas; `render-dom` maps constraints directly to fluid
   flexbox/grid CSS (breakpoints 640/1152) for preview and export. Both consume
   the same doc; eval cross-checks them.
6. **Full-doc generation with stable section ids** (v1) over patch ops: simpler
   decoding target for a 31B; id-diffing recovers patch-quality history. Repair
   loop capped at 2 attempts; failures recorded (they're eval data).
7. **Append-only SQLite DAG, content-addressed docs.** In-process, one file;
   semantic-grain nodes + keystroke sidecar table. Alternatives rejected for v1:
   Convex (lock-in, network hop, premature), PocketBase (redundant process),
   ArcadeDB (graph DB for parent-pointer lookups is overkill). Plain exportable
   rows are the paradigm-shift insurance.
8. **No LangChain/LangGraph/Temporal/Effect/Lit/UnoCSS.** Direct AI SDK calls,
   a while-loop repair pipeline, native custom element, vanilla CSS from the
   engine. Each rejected dependency is either abstraction over problems we don't
   have or a colonizing runtime. Tailwind exists only inside `apps/studio`
   (shadcn-svelte requirement); never in packages.
9. **Exemplars as first-class corpus.** 25–30 hand-transcribed fragments
   (structure only — never assets/copy — studied from Cargo/Readymag/Awwwards),
   tag-retrieved into prompts. Serves few-shot quality, template gallery, drag
   palette, and future SFT/RL seed.
10. **Mock provider behind `MA_MOCK=1`** streams fixture docs so all studio/UI
    milestones proceed before the Cerebras key exists; live model id verified
    against the Cerebras catalog at implementation time, never hardcoded blind.

## Risks / Trade-offs

- [Gemma 4 31B underperforms on deep trees] → structured outputs pin grammar;
  exemplars + doctrine prompt carry quality; eval harness quantifies before/after
  every prompt change; model swap is a config change (OpenAI-compatible API).
- [Text-measurement heuristic drifts from browser reality] → heuristic isolated
  in `solver/src/measure.ts` as a replaceable module; eval layer 2 catches
  systemic overflow; canvas painter era can adopt real metrics.
- [Closed vocabulary can't express a requested layout] → `custom` role +
  deliberate-growth process (add primitive with defined semantics); never CSS
  leakage.
- [Full-doc regeneration reshuffles untouched sections] → stable-id soft
  contract verified by diff; DAG rewind makes any churn non-destructive.
- [Breakpoint contract (640/1152) misrepresents pre-baked designs between
  widths] → constraints map to inherently fluid flex/grid; pre-baked widths are
  solve/eval targets, not rendering cliffs.

## Migration Plan

Greenfield — no migration. Rollback = git. Milestones M0–M6 land strictly in
order (SPEC.md §14), each green (`pnpm check && pnpm test`) before the next.

## Open Questions

- Exact Cerebras model id for Gemma 4 31B (verify against live catalog at M4).
- Judge model for eval layer 4 (`--judge`) — Gemma itself vs Claude; decided at
  M5, off by default either way.
