# web-component

Native `<make-anything>` custom element in `@makeanything/element` — the
brownfield deliverable. Full contract: SPEC.md §6. Related: `dom-rendering`.

## ADDED Requirements

### Requirement: Native custom element, zero build step
The package SHALL define `<make-anything>` via `customElements.define` with
Shadow DOM, using no component framework (no Lit). It SHALL accept `doc` as a
property (object) with a JSON-string attribute fallback, and `device`, `mode`,
and `bw-config` as attributes, re-rendering on any change. A plain
`<script type="module">` include SHALL suffice to use it from static HTML.

#### Scenario: Renders from plain HTML
- **WHEN** the demo page loads the element module and sets a fixture doc
- **THEN** the shadow root contains the rendered B&W layout for the active device

#### Scenario: Attribute change re-renders
- **WHEN** the `device` attribute changes from `mobile` to `desktop`
- **THEN** the element re-renders using the desktop resolution of the same doc

### Requirement: Node selection event
The element SHALL dispatch a `ma-node-click` CustomEvent with
`detail: { nodeId }` when a rendered node is clicked, as the hook for studio
selection and future direct manipulation.

#### Scenario: Click reports node id
- **WHEN** a user clicks a rendered element belonging to node `hero-1`
- **THEN** a `ma-node-click` event fires with `detail.nodeId === 'hero-1'`
