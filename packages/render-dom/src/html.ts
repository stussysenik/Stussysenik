import { assertNever } from '@makeanything/dsl';
import type { Content, Doc, LayoutNode, Section, TextLevel } from '@makeanything/dsl';
import type { BwConfig } from './types.ts';

// doc → view-source-clean markup (SPEC §5.1). Every node becomes an element with
// a stable `ma-<id>` class (its geometry hook) plus a kind class (its skin hook).
// Structure and source order mirror the doc exactly — the studio reads this back.

type Node = LayoutNode | Section;

export function renderHtml(doc: Doc, bw: BwConfig | null): string {
  const rootClasses = ['ma-root', bw?.textMode === 'bars' ? 'ma-bars' : ''].filter(Boolean).join(' ');
  const body = doc.sections.map((s) => node(s)).join('');
  return `<div class="${rootClasses}">${body}</div>`;
}

function node(n: Node): string {
  const cls = classes(n);
  const attrs = `class="${cls}" data-ma-id="${attr(n.id)}"`;
  switch (n.kind) {
    case 'section':
      return `<section ${attrs} data-ma-role="${attr(n.role)}">${children(n)}</section>`;
    case 'row':
    case 'column':
    case 'grid':
      return `<div ${attrs}>${children(n)}</div>`;
    case 'el':
      return el(n, attrs);
    default:
      return assertNever(n);
  }
}

function children(n: Extract<Node, { children: Node[] }>): string {
  return n.children.map((c) => node(c)).join('');
}

function classes(n: Node): string {
  const kind = `ma-${n.kind}`;
  if (n.kind === 'el' && n.content?.kind === 'text') return `ma-el ma-${attr(n.id)} ma-text-${n.content.level}`;
  return `${kind} ma-${attr(n.id)}`;
}

// A leaf. Empty els are structural spacers; content els carry text/media/control.
function el(n: Extract<Node, { kind: 'el' }>, attrs: string): string {
  const c = n.content;
  if (c === undefined) return `<div ${attrs}></div>`;
  switch (c.kind) {
    case 'text':
      return `<${tag(c.level)} ${attrs}>${esc(c.text)}</${tag(c.level)}>`;
    case 'media':
      return `<div ${attrs} ${mediaClasses(c)}></div>`;
    case 'control':
      return control(c, attrs);
    default:
      return assertNever(c);
  }
}

function mediaClasses(c: Extract<Content, { kind: 'media' }>): string {
  const aspect = (c.aspect ?? '4:3').replace(':', '-');
  return `class="ma-media ma-aspect-${aspect}" role="img" aria-label="${attr(c.media)}"`;
}

function control(c: Extract<Content, { kind: 'control' }>, attrs: string): string {
  const cls = `${attrs.replace('class="', `class="ma-control ma-control-${c.control} `)}`;
  switch (c.control) {
    case 'button':
      return `<div ${cls}><button type="button">${esc(c.label)}</button></div>`;
    case 'input':
      return `<div ${cls}><input type="text" placeholder="${attr(c.label)}" aria-label="${attr(c.label)}"></div>`;
    case 'select':
      return `<div ${cls}><select aria-label="${attr(c.label)}"><option>${esc(c.label)}</option></select></div>`;
    case 'checkbox':
      return `<div ${cls}><label><input type="checkbox">${esc(c.label)}</label></div>`;
    default:
      return assertNever(c.control);
  }
}

// Text level → semantic element. `display` shares the h1 tag; class-driven type
// scale distinguishes them visually.
function tag(level: TextLevel): string {
  switch (level) {
    case 'display':
    case 'h1':
      return 'h1';
    case 'h2':
      return 'h2';
    case 'h3':
      return 'h3';
    case 'body':
    case 'small':
    case 'caption':
      return 'p';
    default:
      return assertNever(level);
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function attr(s: string): string {
  return esc(s).replace(/"/g, '&quot;');
}
