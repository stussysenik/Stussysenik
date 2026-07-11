# Tasks: add-make-anything-v1

Milestones M0–M6 from SPEC.md §14, decomposed. Land groups strictly in order;
every group ends with `pnpm check && pnpm test` green before the next begins.

## 1. M0 — Workspace scaffold

- [x] 1.1 Init pnpm workspace: `packages/{dsl,solver,render-dom,element,exemplars}`, `apps/{studio,eval}`, stub entrypoints
- [x] 1.2 Wire tooling: strict tsc project refs, oxlint (correctness/suspicious/perf=error), prettier, vitest; root scripts `lint`/`typecheck`/`check`/`test`/`eval`/`dev`
- [x] 1.3 Scaffold SvelteKit studio (Svelte 5, Tailwind confined here, shadcn-svelte) serving a blank shell; add `.env.example` (`CEREBRAS_API_KEY`, `MA_MOCK`)
- [x] 1.4 Verify acceptance: `pnpm check && pnpm test` exit 0; `pnpm dev` serves

## 2. M1 — @makeanything/dsl

- [x] 2.1 Zod schemas per SPEC §3: devices, `Responsive<T>` + `resolve`, sizes, spacing scale, padding, alignment, nodes, section roles, content, doc
- [x] 2.2 Theme schema (fixed slots, free values), `DEFAULT_TYPE_SCALE`, branded ids, `assertNever`
- [x] 2.3 `canonicalize`, `docJsonSchema()`, `parseDoc`; fixture docs (one per section role) in `dsl/fixtures/`
- [x] 2.4 Tests: cascade resolution, illegal-doc rejection (bad spacing, nested section, unknown kind, style leakage), canonicalize stability, JSON-schema round-trip for all fixtures

## 3. M2 — @makeanything/solver

- [x] 3.1 `solve(doc, device)`: row/column distribution (px→shrink→fill weights), grid row-major flow, padding/spacing/alignment
- [x] 3.2 `measure.ts` heuristic (0.52×fontSize, wrap, line count) + media aspect heights; warnings as values (overflow-x, fill-in-unbounded), clamping, never-throw
- [x] 3.3 Tests: distribution math cases, overflow warning emission, grid row heights, determinism (two runs deep-equal), golden resolved-tree snapshots for all fixtures × 3 devices

## 4. M3 — render-dom + element

- [ ] 4.1 `renderDoc`: constraint→flex/grid CSS mapping, `ma-<nodeId>` classes, media queries at 640/1152, theme tokens as custom properties
- [ ] 4.2 Parametric B&W mode (outlineWidth, showRoleLabels, textMode, mediaGlyph, ink/paper) with SPEC defaults
- [ ] 4.3 `<make-anything>` custom element: Shadow DOM, doc property + attribute fallback, device/mode/bw-config attributes, `ma-node-click` event
- [ ] 4.4 No-build demo page rendering a fixture at 3 devices; CSS snapshot tests; playwright check (dev-dep): section count and source order match doc; clicks report node ids

## 5. M4 — Studio core (datagraph + generation + shell)

- [x] 5.1 SQLite (better-sqlite3, WAL): projects/docs/nodes/events per SPEC §8; append-only guards; parseDoc gate on every write
- [x] 5.2 Generation route: AI SDK `streamObject` with `docJsonSchema()`; Cerebras provider (verify live Gemma 4 31B model id) + deterministic mock provider (`MA_MOCK=1`) through the same path
- [x] 5.3 Prompt assembly from versioned `prompts/*.md` (doctrine, vocabulary crib, exemplar slots, edit context with preserve-ids); bounded repair loop (2 attempts, honest failure, failures logged)
- [x] 5.4 Studio UI: prompt box (⌘↵) → streaming skeleton on `<make-anything>` canvas; device switcher; selection outline + breadcrumb; B&W/FULL-DESIGN toggle (FULL-DESIGN disabled)
- [x] 5.5 History rail: DAG timeline with forks, rewind on click, branch on generate-from-history; section-id diff marks untouched sections
- [x] 5.6 Playwright walkthrough: generate (mock) → edit → rewind → branch → both branches visible; restart → history intact; DB rows validate; HEAD correct at each step

## 6. M5 — Exemplars + prompts + eval

- [ ] 6.1 Hand-transcribe 25+ exemplars (12 roles × 2–3 aesthetics; structure-only from Cargo/Readymag/Awwwards study; original dummy copy); package test: all parse + solve warning-free × 3 devices
- [ ] 6.2 `retrieve(role, styleHints, k)` tag scoring; wire into prompt assembly
- [ ] 6.3 Golden set (~50 prompts across roles/pages/devices); eval CLI layers 1–2 (parse rate, solve rate)
- [ ] 6.4 Layer 3 discipline lints as pure importable functions (spacing variety, hierarchy, non-empty sections, depth ≤ 6, alignment, grid counts, real-copy check); layer 4 stub behind `--judge`
- [ ] 6.5 Scoreboard output with per-layer × per-role rates + delta vs `baseline.json`; commit a baseline (mock; live run when key arrives)

## 7. M6 — Manual ops + export

- [ ] 7.1 Four manual ops (move up/down, delete, duplicate, insert exemplar from palette) writing `manual-op` DAG nodes with op JSON as intent
- [ ] 7.2 `GET /api/export/:nodeId` → self-contained `index.html` (inline css, two breakpoints, monochrome tokens, zero script tags)
- [ ] 7.3 Playwright: each manual op appends a correct `user`-author node; export opens from `file://`, renders at 375/1440, contains no `<script>`
- [ ] 7.4 Final gate: full-suite `pnpm check && pnpm test && pnpm eval`; reliability targets reported (parse ≥ 98, solve ≥ 95, lints ≥ 85 pending live key)
