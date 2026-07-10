# baked-export

Dependency-free static export — the trust artifact. Full contract: SPEC.md §11.
Related: `dom-rendering`, `datagraph-history`.

## ADDED Requirements

### Requirement: Self-contained zero-dependency export
Exporting any DAG node SHALL produce a single self-contained `index.html`
(render-dom html + css inlined, the two-breakpoint contract, default monochrome
tokens for theme-less docs) containing no `<script>` tags, no external
requests, and no runtime dependency. It SHALL open correctly from `file://`.

#### Scenario: Export opens from disk
- **WHEN** the exported `index.html` is opened via `file://`
- **THEN** the layout renders correctly at 375px and 1440px viewport widths
  with zero network requests and zero script tags

#### Scenario: Any historical node exportable
- **WHEN** the user exports a node that is not HEAD
- **THEN** the export reflects exactly that node's document state
