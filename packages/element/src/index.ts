// @makeanything/element — the <make-anything> native custom element (no Lit).
// The brownfield deliverable: a plain `<script type="module">` include, zero
// build step for the consumer, zero runtime deps beyond the engine (SPEC §6).

import { DEVICES, parseDoc } from '@makeanything/dsl';
import type { Device, Doc } from '@makeanything/dsl';
import { renderDoc } from '@makeanything/render-dom';
import type { BwConfig, RenderOpts } from '@makeanything/render-dom';

export const ELEMENT_TAG = 'make-anything' as const;

const MODES = ['bw', 'full'] as const;
type Mode = (typeof MODES)[number];

// <make-anything device="mobile" mode="bw" bw-config="{…}"></make-anything>
// `doc` is a property (an object); `device`/`mode`/`bw-config` are attributes,
// with a JSON-string `doc` attribute as the no-scripting fallback.
export class MakeAnythingElement extends HTMLElement {
  static readonly observedAttributes = ['doc', 'device', 'mode', 'bw-config'];

  #doc: Doc | null = null;
  readonly #sheet = new CSSStyleSheet();
  readonly #shadow: ShadowRoot;

  constructor() {
    super();
    this.#shadow = this.attachShadow({ mode: 'open' });
    this.#shadow.adoptedStyleSheets = [this.#sheet];
    this.#shadow.addEventListener('click', this.#onClick);
  }

  connectedCallback(): void {
    this.#render();
  }

  attributeChangedCallback(): void {
    this.#render();
  }

  // The layout document as a live object — the studio's primary input path.
  get doc(): Doc | null {
    return this.#doc;
  }
  set doc(value: Doc | null) {
    this.#doc = value;
    this.#render();
  }

  get device(): Device {
    const v = this.getAttribute('device');
    return v !== null && v in DEVICES ? (v as Device) : 'mobile';
  }
  set device(value: Device) {
    this.setAttribute('device', value);
  }

  get mode(): Mode {
    const v = this.getAttribute('mode');
    return v === 'full' ? 'full' : 'bw';
  }
  set mode(value: Mode) {
    this.setAttribute('mode', value);
  }

  #render(): void {
    const doc = this.#resolveDoc();
    if (doc === null) {
      this.#shadow.replaceChildren();
      this.#sheet.replaceSync('');
      return;
    }
    const opts: RenderOpts =
      this.mode === 'bw'
        ? { breakpoints: 'container', bw: this.#bwConfig() }
        : { breakpoints: 'container' };
    const { html, css } = renderDoc(doc, opts);
    this.#sheet.replaceSync(css);
    this.#shadow.innerHTML = html;
    const root = this.#shadow.querySelector<HTMLElement>('.ma-root');
    root?.style.setProperty('--ma-width', `${DEVICES[this.device]}px`);
  }

  // Property wins; the attribute is the scriptless fallback. Malformed JSON or an
  // invalid doc yields null rather than throwing — the element never crashes a
  // host page.
  #resolveDoc(): Doc | null {
    if (this.#doc !== null) return this.#doc;
    const raw = this.getAttribute('doc');
    if (raw === null) return null;
    try {
      return parseDoc(JSON.parse(raw));
    } catch {
      return null;
    }
  }

  #bwConfig(): Partial<BwConfig> {
    const raw = this.getAttribute('bw-config');
    if (raw === null) return {};
    try {
      return JSON.parse(raw) as Partial<BwConfig>;
    } catch {
      return {};
    }
  }

  // Selection mechanism (and the future drag-n-drop hook): the nearest node's id.
  readonly #onClick = (event: Event): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const hit = target.closest('[data-ma-id]');
    const nodeId = hit?.getAttribute('data-ma-id');
    if (nodeId === null || nodeId === undefined) return;
    this.dispatchEvent(new CustomEvent('ma-node-click', { detail: { nodeId }, bubbles: true, composed: true }));
  };
}

if (customElements.get(ELEMENT_TAG) === undefined) {
  customElements.define(ELEMENT_TAG, MakeAnythingElement);
}

// Ambient typing so `document.createElement('make-anything')` and JSX/TS hosts
// see the element (SPEC §6, §13).
declare global {
  interface HTMLElementTagNameMap {
    'make-anything': MakeAnythingElement;
  }
}
