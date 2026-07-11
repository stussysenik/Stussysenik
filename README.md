Note: Update, I think it'd be worthwhile to also spend some time like essentially what would be the right analysis of like images and such to feed the context of the AI/LLM... I guess what I'm saying like we could teach an AI probably how to improve the quality and such I'd say.

# make-anything

**Generate real, responsive website layouts — not wireframes, not mockups — from a description or a screenshot, in a layout language where invalid layouts are unrepresentable.**

---

## ⏱ The 1-minute version

make-anything is a v0-style generation studio with one central bet:

> LLM-generated layouts break because CSS is an open world — a million ways to say
> anything, most subtly wrong at some viewport. We make the model speak a **closed
> constraint vocabulary** (borrowed from Elm's `elm-ui`) where almost every
> expressible layout is a *valid* layout. Quality comes from the language, not
> from hoping the model writes good CSS.

You type "editorial hero, asymmetric, headline overlapping the image" — or paste a
screenshot — and a layout skeleton streams onto the canvas in real time (Cerebras
inference, ~1,800 tok/s), pre-baked for three devices: **mobile 390 · tablet 834 ·
desktop 1440**.

- **B&W mode** — outlines + real text. Better than a wireframe because it *is* the
  artifact: the actual responsive layout, stripped of styling, tangible and moldable.
- **FULL-DESIGN mode** — the same tree plus a generated design-token theme.
- **Infinite rewind** — every generation and every manual edit is a node in an
  append-only DAG. Rewind, branch, compare. Nothing is ever lost.
- **Export** — baked, dependency-free HTML/CSS, or a native `<make-anything>` web
  component that drops into any React / Svelte / Vue / plain-HTML brownfield app.

The moat is not the inference — everyone has that. The moat is the harness: the
closed vocabulary, the curated exemplar corpus, the prompt engineering, and the
datagraph that turns every user session into training signal.

## ⏱ The 10-minute version

### The bet, precisely

`elm-ui` proved that layout doesn't need CSS's degrees of freedom. Its vocabulary —
`row`, `column`, `el`, `width fill`, `fillPortion 2`, `spacing 24`, alignment — is a
small set of constraints that *always solve*. We take those **semantics** (not the
Elm compiler) and express them as a JSON DSL specified in Zod. That schema is the
single source of truth three ways:

1. **The compiler's truth** — every engine type is `z.infer` of it.
2. **The decoder's truth** — its JSON Schema drives Cerebras structured outputs, so
   the model is *grammatically incapable* of emitting an illegal document.
3. **The datagraph's truth** — every node written to history validates against it.

A 31B model choosing from constraints that always solve beats a frontier model
free-styling CSS. That's the hook and the central piece.

### The document: two layers, never mixed

- **Layout tree** — structure and constraints only. No color, font, shadow, or
  radius ever appears here. One tree serves all devices via per-node, mobile-first
  overrides (`columns: {base: 1, tablet: 2, desktop: 3}`).
- **Theme** — design tokens (palette, type scale, spacing scale, radii, elevation)
  plus per-node token assignments. Token *slots* are fixed; token *values* are free.
  That's where design creativity lives — unbounded, but still validatable.

**B&W mode is the bare layout tree** rendered through a parametric outline config —
not a filter, not a separate generation. **FULL-DESIGN is a second, cheaper,
style-only pass** that never touches layout. Iterate cheap in B&W, commit to
structure, then pay for design — or export the skeleton and style elsewhere.

### The solver

A pure function: `solve(doc, device) → resolved layout tree of rects`. Zero
dependencies, zero DOM, deterministic — same document in, same pixels out, forever.
Render targets consume the resolved tree: DOM renderer first; a canvas/SDF painter
later gets buttery direct manipulation and infinite zoom *without touching the
solver*.

### The datagraph (infinite rewind)

Every document state is content-addressed (hash of canonical JSON). Every change —
LLM generation, style pass, manual drag — is an **append-only DAG node**:
`{parents, author: model|user, intent, docHash}`. Rewind is moving a pointer.
Branching is two children of one parent. Diffing is meaningful because the
vocabulary is closed.

And it's the training-data flywheel: every edge is `(state, intent) → state'`;
every human correction of a model output is a labeled preference pair. The
datagraph isn't a feature bolted onto the product — it *is* the RL dataset writing
itself. Storage: embedded SQLite, one file. Convex is the designated successor at
multi-user service-time.

### Generation

Cerebras **Gemma 4 31B** — multimodal, so text prompts and screenshots share one
pipeline. Full-document per turn with stable section ids (so whole-doc regeneration
still diffs cleanly into the DAG), streamed — a half-arrived tree is still a valid
tree, which is why skeleton loading is free. Validate → repair loop on the rare
schema miss.

Prompts are assembled from: the doctrine, the vocabulary, **2–3 retrieved
exemplars**, and the user's intent. Exemplars are ~25–30 hand-transcribed section
fragments in our DSL — the *structure* (never the assets) of exceptional layouts
studied from Cargo, Readymag, Awwwards. They quadruple-serve: few-shot quality
lever, studio template gallery, drag-and-drop palette, and SFT/RL seed corpus.

### Sections

Twelve roles, tagged on section nodes:
`nav · hero · features · gallery · testimonials · pricing · faq · cta · footer ·
content · form · custom`. Roles let prompts, diffs, drag-and-drop, and reward
functions speak in sections. Layout inside a section is free DSL.

### Reliability is measured, not vibed

`pnpm eval` runs ~50 golden prompts (12 roles × 3 devices, terse to gnarly) through
four layers: **parse rate** (schema-valid?) → **solve rate** (no pathology at any
width?) → **discipline lints** (spacing-scale adherence, alignment, type sanity) →
**taste score** (vision judge on the rendered PNG). Every prompt tweak and
vocabulary change gets a before/after number. Layers 1–3 are reward functions
already — the RL groundwork ships in week one.

### The stack

| | |
|---|---|
| Engine | Zero-dependency vanilla TS packages + **native custom element** (no Lit) |
| DSL spec | Zod (single source of truth) |
| Studio | SvelteKit + shadcn-svelte (bits-ui) + Vercel AI SDK |
| Inference | Cerebras Gemma 4 31B, structured outputs |
| History | Embedded SQLite, append-only DAG |
| Tooling | pnpm workspaces · oxlint · strict tsc · vitest · prettier |
| Not used, deliberately | LangChain, LangGraph, Temporal, Effect.ts, UnoCSS, Lit, ORMs |

Tailwind exists only inside the studio app (shadcn requires it) and never crosses
into `packages/`. The engine emits plain, view-source-clean CSS it computes itself.

## 🕳 The deep end

The full technical specification — every locked decision with its rationale, the
DSL sketch, the DAG schema, the eval rubric, the TypeScript doctrine, and the
implementation milestones — lives in **[SPEC.md](./SPEC.md)**.

The short version of the philosophy:

- **Code is a sacred liability.** The engine stays small because the thinking is in
  the language design, not the implementation.
- **Impossible states unrepresentable** — Elm's discipline, imported into TS via
  schema-first types, discriminated unions, and exhaustiveness checks.
- **Web standards are the timelessness strategy.** The export depends on the
  platform, period. It should still render in 2036.
- **Every keyword is sourced, not invented** — elm-ui and CSS-spec terminology,
  NASA-graphics-manual discipline. Nothing arbitrary, nothing cute.
- **The moat is taste, captured.** Curated exemplars in, discipline lints enforced,
  human corrections harvested. Everyone has the same inference; how you tame the
  beast is the product.
