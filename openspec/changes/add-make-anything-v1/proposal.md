# Proposal: add-make-anything-v1

## Why

LLM-generated web layouts fail because HTML/CSS is an open world — countless ways
to express any layout, most subtly broken at some viewport. make-anything bets
that a **closed constraint vocabulary** (elm-ui semantics, JSON-encoded,
Zod-specified, enforced at the decoder via structured outputs) makes invalid
layouts unrepresentable, so a fast 31B model (Cerebras Gemma 4 31B, ~1,800 tok/s)
generates reliable, streaming, responsive layout skeletons. This change builds
the v1: reliable B&W section/page generation across three pre-baked devices with
infinite history rewind. The full locked product spec is `SPEC.md` at repo root;
this change decomposes it into capabilities and verifiable tasks.

## What Changes

- New pnpm monorepo: zero-dep engine packages (`@makeanything/dsl`, `solver`,
  `render-dom`, `element`, `exemplars`) + `apps/studio` (SvelteKit) + `apps/eval`.
- Layout DSL as Zod schemas — single source of truth for compiler types, decoder
  grammar (JSON Schema for structured outputs), and history validation.
- Deterministic pure layout solver: `solve(doc, device) → resolved rect tree`.
- DOM renderer mapping constraints → fluid standards CSS, with parametric B&W
  outline mode; native `<make-anything>` custom element (no Lit).
- Append-only SQLite datagraph: content-addressed doc states, DAG nodes for every
  model/user edit; rewind = move HEAD, branch = fork from any node.
- Generation pipeline: Cerebras Gemma 4 31B via AI SDK `streamObject`, full-doc
  per turn with stable section ids, validate→repair loop, mock provider for
  keyless development.
- 25–30 hand-transcribed exemplar section fragments + tag-based retrieval feeding
  few-shot prompt assembly.
- Studio shell: prompt → streaming skeleton canvas, device switcher, history
  rail, four manual section ops.
- Baked export: single self-contained `index.html`, zero JS, zero deps.
- Eval harness: ~50 golden prompts × 4 layers (parse / solve / lints / judge);
  targets parse ≥ 98%, solve ≥ 95%, lints ≥ 85%.

## Capabilities

### New Capabilities

- `layout-dsl`: closed layout vocabulary — devices, responsive cascade, sizes,
  spacing scale, nodes, section roles, content, theme slots; canonicalization and
  JSON-schema export.
- `layout-solver`: deterministic constraint resolution to rect trees with
  warnings-as-values (overflow, degenerate constraints).
- `dom-rendering`: constraint → fluid CSS/HTML mapping with breakpoint contract
  and parametric B&W outline rendering.
- `web-component`: `<make-anything>` native custom element for brownfield embeds.
- `exemplar-library`: curated DSL fragments with tag retrieval.
- `datagraph-history`: append-only DAG persistence, content addressing, rewind
  and branching.
- `generation-pipeline`: prompt assembly, structured-output streaming generation,
  repair loop, mock provider.
- `studio-shell`: the v1 studio UI (canvas, devices, history rail, manual ops).
- `baked-export`: dependency-free static HTML export.
- `eval-harness`: golden-prompt reliability gate with layered scoring.

### Modified Capabilities

(none — greenfield)

## Impact

- New codebase (empty repo today: README.md, SPEC.md only). No existing systems
  affected.
- External dependencies: zod (dsl), better-sqlite3 + AI SDK + SvelteKit stack
  (studio only), playwright (eval/tests, dev-only). Engine packages otherwise
  zero-dep by contract.
- External service: Cerebras inference (`CEREBRAS_API_KEY`, arrives later —
  mock provider unblocks all UI work).
