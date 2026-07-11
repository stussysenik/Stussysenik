# The layout vocabulary

A document is `{ "version": 1, "title": string, "sections": Section[] }`. The
grammar is closed — use only these shapes. Anything outside it is invalid.

**Nodes** (every node has a string `id`):

- `section` — `{ id, kind:"section", role, children }`. `role` is one of
  `nav hero features gallery testimonials pricing faq cta footer content form custom`.
  Sections never nest.
- `row` — `{ id, kind:"row", children, spacing?, alignX?, alignY?, width?, padding?, visible? }`.
  Lays children horizontally.
- `column` — same as `row` but stacks children vertically.
- `grid` — `{ id, kind:"grid", children, columns, gap?, ... }`. `columns` is a
  number (or responsive, see below).
- `el` — `{ id, kind:"el", content?, width?, ... }`. A leaf.

**Content** (only on `el`):

- text — `{ kind:"text", text, level }`, `level` ∈
  `display h1 h2 h3 body small caption`.
- media — `{ kind:"media", media, aspect? }`, `media` ∈
  `image video icon logo avatar`, `aspect` ∈ `1:1 4:3 16:9 3:4 21:9`.
- control — `{ kind:"control", control, label? }`, `control` ∈
  `button input select checkbox`.

**Width** (`width` on any node): `{kind:"px",value}` (1–1440),
`{kind:"fill"}` (take remaining space), `{kind:"fillPortion",n}` (weighted
fill, n 1–12), `{kind:"shrink"}` (hug content).

**Spacing / padding / gap**: one of `0 4 8 12 16 24 32 48 64 96 128`.
`padding` may be a single value or `{x, y}`.

**Alignment**: `alignX` ∈ `left centerX right`; `alignY` ∈ `top centerY bottom`.

**Responsive values**: any of `width`, `spacing`, `columns`, `visible`, `padding`,
`alignX`, `alignY` may be either a plain value or
`{ "base": v, "tablet": v?, "desktop": v? }`. `base` is mobile; the others
cascade upward. Use this to reflow between devices.

## Two micro-examples

A centered hero:

```json
{ "id": "hero", "kind": "section", "role": "hero", "padding": { "x": 24, "y": 96 },
  "children": [ { "id": "hero-col", "kind": "column", "width": { "kind": "fill" },
    "alignX": "centerX", "spacing": 24, "children": [
      { "id": "hero-h", "kind": "el", "content": { "kind": "text", "text": "Ship layouts, not CSS", "level": "display" } },
      { "id": "hero-cta", "kind": "el", "width": { "kind": "px", "value": 160 }, "content": { "kind": "control", "control": "button", "label": "Get started" } } ] } ] }
```

A feature grid that reflows 1→3 columns:

```json
{ "id": "features", "kind": "section", "role": "features", "padding": { "x": 24, "y": 64 },
  "children": [ { "id": "feat-grid", "kind": "grid", "width": { "kind": "fill" },
    "columns": { "base": 1, "tablet": 3 }, "gap": 32, "children": [ ] } ] }
```
