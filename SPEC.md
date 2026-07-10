# make-anything — Technical Specification v1

**Status:** locked (product decisions interviewed and resolved 2026-07-10)
**Audience:** the implementing agent (Claude Opus 4.8). This document is the
contract. Where it is explicit, follow it exactly. Where it is silent, choose the
smallest thing consistent with §1 and note the choice in code review notes.

---

## 0. How to read this spec

- **§1–§2** — what we are building and deliberately not building.
- **§3–§9** — the engine contracts (DSL, solver, renderers, element, exemplars,
  datagraph, generation). These are precise; implement as written.
- **§10–§12** — studio app, export, eval harness.
- **§13** — TypeScript doctrine. Non-negotiable, enforced in review.
- **§14** — ordered milestones M0–M6 with acceptance criteria. Implement in order;
  each milestone lands green before the next begins.
- **§15** — future work. Do not implement; do not block it architecturally.

Global definition of done for any milestone: `pnpm check` (oxlint + strict
`tsc --noEmit`) exits 0, `pnpm test` green, no TODOs introduced, no dependency
added beyond those named in this spec without explicit approval.

## 1. Goals & the central bet

Build a v0-style layout-generation studio whose quality lever is a **closed
constraint vocabulary** (elm-ui semantics, JSON-encoded, Zod-specified) instead of
open-world HTML/CSS. The model cannot emit an invalid layout because the decoder
grammar (structured outputs) and the schema make illegal states unrepresentable.

v1 hill: **reliable B&W (outline) generation of sections and full pages** across
three pre-baked devices, streamed live, with infinite history rewind.

Non-goals for v1 (explicitly out of scope):
- No production backend, auth, or multi-user anything. Single user, local.
- No FULL-DESIGN theme generation pass (schema is defined, pass is not built).
- No animations, no interactivity inside generated artifacts (static layout).
- No canvas/WebGL painter (solver must not preclude it).
- No screenshot/multimodal input path (pipeline must not preclude it — Gemma 4 31B
  is multimodal; the input contract in §9 already accommodates images later).
- No CRDTs, no realtime sync, no Convex.
- No RL training. The eval harness (§12) and datagraph (§8) *are* the groundwork.

## 2. Repository layout & tooling

pnpm workspace monorepo:

```
packages/
  dsl/          Zod schemas = THE spec. Only runtime dep in the engine: zod.
  solver/       pure layout resolution. Zero runtime deps.
  render-dom/   doc → DOM/CSS. Zero runtime deps.
  element/      <make-anything> native custom element. Zero runtime deps.
  exemplars/    curated DSL fragments + retrieval. Zero runtime deps.
apps/
  studio/       SvelteKit + shadcn-svelte + Tailwind + AI SDK + better-sqlite3.
  eval/         eval CLI (golden prompts, lints, screenshots via playwright).
```

- **Tooling:** pnpm workspaces · TypeScript strict (`"strict": true`, no `any`) ·
  `oxlint` (categories correctness/suspicious/perf = error; style/pedantic = off;
  plugins: typescript, unicorn, oxc, import, promise) · prettier · vitest.
- Root scripts: `lint`, `typecheck`, `check` (= oxlint && tsc -b --noEmit across
  workspace), `test`, `eval`, `dev` (studio).
- **No** Turborepo/Nx, Lit, LangChain/LangGraph, Temporal, Effect.ts, UnoCSS, ORMs.
- Tailwind is confined to `apps/studio`. Engine packages emit plain CSS strings.
- Naming: npm scope `@makeanything/*`; custom element tag `<make-anything>`.
- Vocabulary doctrine: every DSL keyword is sourced from elm-ui or the CSS spec.
  Never invent terminology when a standard term exists.

## 3. `@makeanything/dsl` — the document schema

Single source of truth. Everything below is expressed as Zod schemas; all engine
types are `z.infer` of them. The package also exports:

- `docJsonSchema()` — JSON Schema (draft the Cerebras structured-outputs API
  accepts) generated from the Zod doc schema, used as the decoder grammar.
- `parseDoc(unknown): Doc` — boundary validation (throws ZodError).
- `canonicalize(doc): string` — deterministic JSON: sorted object keys, no
  whitespace, numbers as shortest form. Used for hashing (§8).

### 3.1 Devices

```ts
const DEVICES = { mobile: 390, tablet: 834, desktop: 1440 } as const;
type Device = keyof typeof DEVICES; // 'mobile' | 'tablet' | 'desktop'
```

Fixed. Not configurable in v1.

### 3.2 Responsive values — mobile-first cascade

```ts
type Responsive<T> = T | { base: T; tablet?: T; desktop?: T };
```

Resolution for device D: `desktop → desktop ?? tablet ?? base`,
`tablet → tablet ?? base`, `mobile → base`. Implement once in `dsl` as
`resolve<T>(r: Responsive<T>, device: Device): T` — solver and renderers must use
it, never re-implement the cascade.

### 3.3 Sizes and spacing

```ts
type Size =
  | { kind: 'px'; value: number }        // int, 1..1440
  | { kind: 'fill' }                      // share remaining space, weight 1
  | { kind: 'fillPortion'; n: number }    // int, 1..12
  | { kind: 'shrink' };                   // fit content

// Spacing discipline: values come from the scale, never free integers.
const SPACING = [0, 4, 8, 12, 16, 24, 32, 48, 64, 96, 128] as const;
type Spacing = (typeof SPACING)[number];

type Padding = Spacing | { x: Spacing; y: Spacing }; // shorthand or per-axis
type AlignX = 'left' | 'centerX' | 'right';           // elm-ui terms
type AlignY = 'top' | 'centerY' | 'bottom';
```

Discriminated unions only. Never optional-field encodings where illegal
combinations become representable.

### 3.4 Layout nodes

```ts
type NodeId = string & { __brand: 'NodeId' };  // 4+ chars, [a-z0-9-]

interface Common {
  id: NodeId;
  width?: Responsive<Size>;    // default: fill for containers, shrink for el
  height?: Responsive<Size>;   // default: shrink
  padding?: Responsive<Padding>;
  alignX?: Responsive<AlignX>;
  alignY?: Responsive<AlignY>;
  visible?: Responsive<boolean>;  // default true; {base:false, desktop:true} etc.
}

type LayoutNode =
  | (Common & { kind: 'el';     content?: Content })            // leaf
  | (Common & { kind: 'row';    spacing?: Responsive<Spacing>; children: LayoutNode[] })
  | (Common & { kind: 'column'; spacing?: Responsive<Spacing>; children: LayoutNode[] })
  | (Common & { kind: 'grid';   columns: Responsive<number>;   // int 1..6
                gap?: Responsive<Spacing>; children: LayoutNode[] });

type SectionRole =
  | 'nav' | 'hero' | 'features' | 'gallery' | 'testimonials' | 'pricing'
  | 'faq' | 'cta' | 'footer' | 'content' | 'form' | 'custom';

type Section = Common & {
  kind: 'section';
  role: SectionRole;
  children: LayoutNode[];   // sections never nest
};
```

Notes:
- `row` children lay out horizontally; on constraint impossibility see solver §4.
- elm-ui's `wrappedRow` is intentionally absent in v1 — `grid` with responsive
  `columns` covers the use cases and is easier for the model. Note as §15 growth.
- Nearby elements (`inFront`, `behindContent`, elm-ui's layering for editorial
  overlap) are §15 growth. The `Common` shape must not make adding them a breaking
  change (they will arrive as an optional `nearby` field).

### 3.5 Content (leaf payloads)

```ts
type Content =
  | { kind: 'text';    text: string;
      level: 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'small' | 'caption' }
  | { kind: 'media';   media: 'image' | 'video' | 'icon' | 'logo' | 'avatar';
      aspect?: '1:1' | '4:3' | '16:9' | '3:4' | '21:9' }   // default 4:3
  | { kind: 'control'; control: 'button' | 'input' | 'select' | 'checkbox';
      label: string };
```

Real dummy text is required from the model (headline copy, not lorem-bars). B&W
mode renders it as real text (§5.2) — this is the "better than a wireframe" claim.

### 3.6 Document

```ts
interface Doc {
  version: 1;
  title: string;
  sections: Section[];       // document = ordered sections
  theme?: Theme;             // absent in B&W mode. Layer 2, §3.7.
}
```

### 3.7 Theme (defined now, generated later — §15)

Token **slots** fixed, **values** free:

```ts
interface Theme {
  palette: { bg: Color; surface: Color; text: Color; muted: Color;
             accent: Color; accentText: Color };          // Color = hex string
  fonts: { heading: string; body: string };               // font-family stacks
  typeScale: Record<Content_text_level, { size: number; lineHeight: number; weight: number }>;
  radius: { sm: number; md: number; lg: number };
  assignments?: Record<NodeId, { bg?: keyof palette; text?: keyof palette;
                                 radius?: keyof radius }>;
}
```

The layout tree never contains a color/font/shadow/radius. Enforced by schema.

## 4. `@makeanything/solver`

```ts
solve(doc: Doc, device: Device, config?: SolverConfig): ResolvedTree
```

Pure, deterministic, zero-dep, no DOM. Same inputs → identical output, forever.

- **Output:** a tree mirroring the doc where every node gains
  `{ x, y, w, h }` (integers, device coordinate space, origin top-left of page)
  plus `warnings: Warning[]` collected at the root.
- **Width algorithm (row):** fixed `px` first; `shrink` measures content; remaining
  width minus spacing gaps distributes across `fill`/`fillPortion` by weight.
  If fixed + shrink exceed available width → clamp proportionally and emit
  `warning: 'overflow-x'` with the node id. Never throw; never produce negative
  sizes. (Warnings are the eval harness's food — §12 layer 2.)
- **Height algorithm (column):** analogous, but page height is unbounded — columns
  grow; `height: fill` inside an unbounded column resolves to shrink + warning.
- **Grid:** row-major flow, `columns` per device, equal column widths, gap from
  scale; row height = max cell height in that row.
- **Text measurement:** deterministic heuristic, no canvas/DOM:
  `charWidth = 0.52 × fontSize` (avg), wrap at available width, height =
  `lines × fontSize × lineHeight`. Type scale defaults (B&W, no theme):
  display 64/1.1/700 · h1 48/1.15/700 · h2 32/1.2/600 · h3 24/1.3/600 ·
  body 16/1.5/400 · small 14/1.45/400 · caption 12/1.4/400 (mobile: display 40,
  h1 32, h2 26; tablet interpolates: display 52, h1 40, h2 30). Put this table in
  `dsl` as `DEFAULT_TYPE_SCALE` so renderers and solver share it.
  The heuristic is a documented, replaceable module (`solver/src/measure.ts`).
- **Media measurement:** width from constraints, height from `aspect`.
- **Role in the system:** the solver's rects are for eval lints, the future canvas
  painter, and direct-manipulation hit-testing. The DOM renderer does NOT position
  by these rects (§5) — but both derive from the same constraints, and eval
  cross-checks them (§12).

## 5. `@makeanything/render-dom`

Two responsibilities, one package, zero deps:

### 5.1 Constraint → CSS mapping (fluid, timeless)

`renderDoc(doc, opts): { html: string; css: string }` — maps constraints directly
to modern standard CSS (flexbox/grid), so output is naturally fluid between the
pre-baked widths:

- `row` → `display:flex`, `column` → `flex-direction:column`, `grid` →
  `display:grid; grid-template-columns:repeat(n, 1fr)`.
- `fill`/`fillPortion n` → `flex-grow:n; flex-basis:0; min-width:0`,
  `px` → `flex: 0 0 Npx`, `shrink` → `flex: 0 0 auto`.
- `spacing`/`gap` → `gap`, `padding` → `padding`, alignment → `justify-*`/`align-*`.
- Responsive overrides → media queries at **`min-width: 640px` (tablet band) and
  `min-width: 1152px` (desktop band)**. These two breakpoints are the export
  contract (chosen: midpoints between pre-baked widths, rounded to standard steps).
- Class names: `ma-<nodeId>`. CSS custom properties for theme tokens (B&W uses the
  default monochrome token set). Output must be readable with view-source — this
  is a product feature, not an aesthetic preference.

### 5.2 B&W render config (parametric, with shipped defaults)

```ts
interface BwConfig {
  outlineWidth: number;        // default 1
  showRoleLabels: boolean;     // default true — tiny corner tag: 'hero', 'pricing'
  textMode: 'real' | 'bars';   // default 'real'
  mediaGlyph: 'slash' | 'cross' | 'blank';  // default 'slash' (▧ diagonal)
  ink: string; paper: string;  // default #111 on #fff
}
```

B&W = `renderDoc(docWithoutTheme, { bw: config })`: 1px outlines on section and
container boxes, real text at the default type scale, media as slashed boxes with
aspect preserved, controls as labeled outlines. No fills, no grays beyond `ink`.

## 6. `@makeanything/element`

Native custom element, ~100 lines, no Lit:

```html
<make-anything device="mobile" mode="bw"></make-anything>
```

- `customElements.define('make-anything', …)`, Shadow DOM, constructable
  stylesheet from `render-dom` css output.
- `doc` is a **property** (object) with an attribute fallback (JSON string);
  `device`, `mode` (`bw` | `full`), `bw-config` (JSON) are attributes. Re-renders
  on change via `attributeChangedCallback` / property setter.
- Emits `ma-node-click` CustomEvent (detail: `{ nodeId }`) — the studio's selection
  mechanism, and the future drag-n-drop hook.
- This package is the brownfield deliverable; it must work from a plain
  `<script type="module">` include with zero build step.

## 7. `@makeanything/exemplars`

- 25–30 hand-transcribed section fragments as typed DSL values: each of the 12
  roles × 2–3 aesthetics (`saas-clean`, `editorial`, `brutalist`).
  **Transcribe structure only** from studied references (Cargo, Readymag,
  Awwwards) — grid rhythms, asymmetry, spacing ratios. Never copy assets or text;
  all content is original dummy copy.
- Shape: `{ id, role, styleTags: string[], description, fragment: Section }`.
  Every fragment must pass `parseDoc` (wrapped in a doc) and solve warning-free at
  all three devices — enforced by a test in this package.
- `retrieve(role | undefined, styleHints: string[], k = 3): Exemplar[]` — dumb
  keyword/tag scoring. No embeddings in v1.
- These are hand-authored during M5 by the implementing agent, reviewed as the
  highest-taste artifact in the repo. Quality bar: each one should look *good*
  in B&W mode, not merely valid.

## 8. Datagraph — SQLite, append-only

In `apps/studio` (better-sqlite3, WAL mode, one file `data/makeanything.db`):

```sql
CREATE TABLE projects ( id TEXT PRIMARY KEY, title TEXT NOT NULL,
                        head_node_id TEXT, created_at INTEGER NOT NULL );

CREATE TABLE docs ( hash TEXT PRIMARY KEY,          -- sha256(canonicalize(doc))
                    json TEXT NOT NULL, created_at INTEGER NOT NULL );

CREATE TABLE nodes ( id TEXT PRIMARY KEY,           -- ulid
                     project_id TEXT NOT NULL REFERENCES projects(id),
                     parent_id TEXT REFERENCES nodes(id),   -- NULL = root
                     author TEXT NOT NULL CHECK (author IN ('model','user')),
                     intent_kind TEXT NOT NULL CHECK (intent_kind IN
                       ('generate','edit','style','manual-op','import')),
                     intent TEXT NOT NULL,          -- prompt text or op JSON, verbatim
                     model_notes TEXT,              -- e.g. vision "what I see" (§15)
                     doc_hash TEXT NOT NULL REFERENCES docs(hash),
                     created_at INTEGER NOT NULL );

CREATE TABLE events ( node_id TEXT NOT NULL REFERENCES nodes(id),
                      seq INTEGER NOT NULL, kind TEXT NOT NULL,
                      payload TEXT NOT NULL, PRIMARY KEY (node_id, seq) );
```

Rules:
- **Append-only.** No UPDATE/DELETE on `nodes`/`docs`, ever (except
  `projects.head_node_id`, which is the moving HEAD pointer).
- Rewind = set `head_node_id` to an ancestor. Branch = new node whose `parent_id`
  is any historical node. Single-parent in v1; merges are §15.
- `events` is the keystroke sidecar (prompt-box editing trace attached to the node
  it produced). Semantic grain lives in `nodes`; noise lives in `events`.
- Every doc written must pass `parseDoc` first. The DAG never stores an invalid
  document.
- Content-addressing dedupes states for free; identical docs share one row.

## 9. Generation pipeline

`apps/studio/src/lib/server/generate.ts`. Vercel AI SDK + `@ai-sdk/cerebras`
(OpenAI-compatible; `CEREBRAS_API_KEY` from `.env.local` — key arrives later, so
ship a deterministic mock provider behind `MA_MOCK=1` that streams a fixture doc;
all UI work happens against the mock).

- **Model:** Gemma 4 31B on Cerebras. Verify the exact model id against the live
  catalog (https://inference-docs.cerebras.ai/models/overview) at implementation
  time; do not hardcode guesses silently.
- **Contract: full document per turn** (create AND edit), via `streamObject`
  against `docJsonSchema()`. Streaming partial trees render immediately — a
  half-arrived doc is a valid skeleton (that IS the loading state; no spinners).
- **Stable section ids:** system prompt requires preserving `id` of sections the
  user didn't ask to change. After an edit generation, diff old→new by section id;
  sections with unchanged ids and unchanged canonical JSON are marked untouched in
  the DAG UI. (Soft contract — verified by diff, not trusted.)
- **Prompt assembly (ordered):**
  1. Doctrine — the design discipline: spacing scale, hierarchy, alignment,
     mobile-first, "real dummy copy, never lorem", NASA-manual sobriety.
  2. Vocabulary crib — the DSL explained tersely with 2 micro-examples.
  3. Retrieved exemplars — `retrieve(roleHint, styleHints, 3)`, as JSON.
  4. For edits: current doc JSON + "preserve untouched section ids".
  5. User intent, verbatim.
  Prompts live in versioned files (`prompts/*.md`), never inline strings — they
  are a moat artifact and get diffed/evaled like code.
- **Repair loop:** structured outputs should make invalid docs rare; if final
  validation still fails, retry ONCE appending the ZodError summary; then surface
  the failure honestly in the UI (and record it — failures are eval data too).
  Max 2 attempts total.
- Every completed generation writes: doc → `docs`, node → `nodes` (intent =
  verbatim prompt), events sidecar, head pointer.

## 10. `apps/studio` — the shell

SvelteKit (Svelte 5) + shadcn-svelte + Tailwind (confined here) + `@ai-sdk/svelte`.
The shell is deliberately disposable chrome around the canvas. v1 surface:

- **Prompt box** (bottom): free text; `⌘↵` generates. Streaming state shows the
  skeleton filling in live on the canvas.
- **Canvas** (center): the `<make-anything>` element (dogfooding the brownfield
  story), scaled-to-fit artboard of the active device. Click = select node
  (`ma-node-click`), selection shown with an accent outline; selected node's
  breadcrumb (`section.hero > row > el`) visible.
- **Device switcher**: mobile / tablet / desktop segmented control. Optional
  tri-view (all three side by side) is a stretch goal, not required.
- **Mode toggle**: B&W / FULL-DESIGN (FULL-DESIGN disabled with "soon" tooltip).
- **History rail** (left): the DAG as a vertical timeline with branch forks;
  click any node → HEAD moves there (rewind); generating from a historical node
  creates a branch. Each entry: author icon (model/user), intent excerpt, time.
- **Manual ops (M6):** move section up/down, delete section, duplicate section,
  insert exemplar from palette — each writes a `manual-op` DAG node with the op
  JSON as intent. (Full drag-n-drop is §15; these four ops prove the two-author
  edit stream.)
- **Export button**: downloads the baked artifact (§11).

## 11. Export (baked)

`GET /api/export/:nodeId` → a single self-contained `index.html`: the
`render-dom` output (html + css inlined, the two media-query breakpoints, default
monochrome tokens for B&W docs). No JS, no runtime, no dependency. View-source
must read clean. (Live-embed export — engine npm package + doc JSON — is §15.)

## 12. `apps/eval` — the reliability gate

`pnpm eval` — CLI, runs against mock or live provider:

- **Golden set:** `apps/eval/golden/*.json` — ~50 prompts spanning the 12 roles ×
  full-page mixes × 3 devices, terse ("pricing, 3 tiers") to gnarly ("editorial
  hero, asymmetric 7/5 split, headline crossing the column gap").
- **Layer 1 — parse rate:** % of generations that validate (`parseDoc`).
- **Layer 2 — solve rate:** % whose docs solve at all 3 devices with zero
  warnings (no overflow-x, no degenerate zero-area nodes, no fill-in-unbounded).
- **Layer 3 — discipline lints** (pure functions over doc + resolved tree):
  section count sanity vs prompt; spacing monotony (≥3 distinct spacing values on
  a page); type hierarchy present (≥1 display|h1, body text exists); alignment
  consistency within rows; depth ≤ 6; every section non-empty; text content is
  real copy (no "lorem", no placeholder-ese); grid children count ≥ columns.
- **Layer 4 — taste (optional, `--judge`):** playwright renders the B&W export at
  3 widths → PNG → vision judge scores 1–10 against a written rubric (hierarchy,
  balance, whitespace discipline). Judge model configurable; off by default.
- Output: scoreboard table per layer × role, plus a delta vs the last committed
  run (`apps/eval/baseline.json`). Every prompt/vocabulary/exemplar change must
  show its before/after here.
- Layers 1–3 are deterministic and are the future RL reward functions; keep them
  pure and importable, not CLI-bound.

Reliability targets to call the v1 hill climbed: parse ≥ 98%, solve ≥ 95%,
lints ≥ 85% on the golden set with the live model.

## 13. TypeScript doctrine (enforced)

1. **Schema-first:** every DSL type is `z.infer`; no hand-written parallel
   interfaces. The Zod file is the spec.
2. **Discriminated unions** for every sum type; never optional-field soups.
3. **Exhaustiveness:** every `switch` on a union ends with `assertNever(x)`
   (shared util in `dsl`). Adding a node kind must fail compilation everywhere
   it isn't handled.
4. **Branded ids:** `NodeId`, `DocHash`, `EvalPromptId` as branded strings.
5. **Data + pure functions.** No classes in engine packages. `readonly` fields,
   `ReadonlyArray`, `satisfies` for preset tables. Parse at the boundary with
   Zod; past the boundary, functions are total — no throws, no mutation, warnings
   as values.

## 14. Milestones (implement strictly in order)

**M0 — Scaffold.** pnpm workspace, all packages/apps stubbed, tooling wired
(`check`, `test` green on empty), `.env.example`, git initialized.
*Accept:* `pnpm check && pnpm test` exits 0; `pnpm dev` serves a blank studio.

**M1 — `dsl`.** Full schema per §3, `resolve`, `canonicalize`, `docJsonSchema`,
`DEFAULT_TYPE_SCALE`, `assertNever`, branded types. Fixture docs (one per section
role) under `dsl/fixtures/`.
*Accept:* vitest covers cascade resolution, rejection of illegal docs (bad
spacing value, nested section, unknown kind), canonicalize stability
(key order/whitespace invariance), JSON-schema round-trip: every fixture
validates against `docJsonSchema()` with a standard JSON-schema validator (dev
dep in tests only).

**M2 — `solver`.** §4 complete, including measure heuristic and warnings.
*Accept:* golden resolved-tree snapshots for all fixtures × 3 devices; unit
tests for row distribution math (px/fill/fillPortion/shrink mixes), overflow
warning emission, grid row heights; determinism test (two runs, deep-equal).

**M3 — `render-dom` + `element`.** §5 + §6.
*Accept:* demo page (`packages/element/demo/index.html`, no build step) renders a
fixture doc in B&W at all 3 devices via the custom element; CSS output snapshot
tests; a headless DOM check (playwright, dev-dep) that rendered section count and
source order match the doc.

**M4 — Studio core.** §8 + §9 (mock provider) + §10 minus manual ops: prompt →
stream → canvas, device switcher, DAG persistence, history rail with
rewind/branch.
*Accept:* scripted walkthrough (playwright): generate (mock) → edit → rewind →
branch → both branches visible; restart the dev server → history intact; every
node in DB validates; `head_node_id` correct after each step.

**M5 — Exemplars + prompts + eval.** §7, prompt assembly per §9, `apps/eval`
layers 1–3 (layer 4 stubbed behind `--judge`).
*Accept:* 25+ exemplars, each solving warning-free ×3 devices (package test);
`pnpm eval` produces the scoreboard on the mock provider; prompts live in
`prompts/*.md`; with a live key present, one recorded eval run committed as
`baseline.json`.

**M6 — Manual ops + export.** Four manual ops (§10) writing `manual-op` DAG
nodes; baked export (§11).
*Accept:* playwright: reorder + delete + insert-exemplar each produce a DAG node
with author `user` and correct doc; exported `index.html` opens from file://,
renders correctly at 375px and 1440px, contains zero `<script>` tags.

## 15. Future (do not build; do not preclude)

FULL-DESIGN style pass (theme-only generation over a frozen tree) · screenshot →
doc via Gemma's vision (input contract: `intent: {text, images[]}`; store the
model's "what I see" in `nodes.model_notes`) · `wrappedRow` + nearby elements
(`inFront`/`behindContent`) for editorial overlap · canvas/SDF painter over
solver rects (direct manipulation, zoom, state-morph animation) · full
drag-n-drop · live-embed export + React/Svelte wrapper packages · Convex at
multi-user service-time · embeddings retrieval for exemplars · RL on datagraph
preference pairs with eval layers 1–3 as reward functions · MDX docs site with
live `<make-anything>` embeds.
