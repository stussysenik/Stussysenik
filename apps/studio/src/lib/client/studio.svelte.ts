// The studio state machine (SPEC.md §10). Svelte 5 runes hold the canvas doc,
// device/mode, selection, and the DAG history; every mutation that persists goes
// through the server routes so SQLite stays the single source of truth. The store
// never touches the DB directly — it reflects it.
import type { Device, Doc } from '@makeanything/dsl';
import { breadcrumb } from './tree.ts';
import { partialToDoc } from './partial.ts';

export interface HistoryNode {
  readonly id: string;
  readonly parent_id: string | null;
  readonly author: 'model' | 'user';
  readonly intent_kind: string;
  readonly intent: string;
  readonly created_at: number;
}

export interface EventInput {
  readonly kind: string;
  readonly payload: string;
}

interface Selection {
  readonly nodeId: string;
  readonly breadcrumb: string;
}

// Mirrors the server's SectionDiff shape (kept local so the client never imports
// server code). The last edit's diff drives the untouched-section marks.
export interface SectionDiff {
  readonly untouched: string[];
  readonly changed: string[];
  readonly added: string[];
  readonly removed: string[];
}

export type Status = 'idle' | 'streaming' | 'error';

export interface StudioInit {
  readonly projectId: string;
  readonly head: string | null;
  readonly doc: Doc | null;
  readonly nodes: readonly HistoryNode[];
}

export class Studio {
  readonly projectId: string;
  head = $state<string | null>(null);
  doc = $state<Doc | null>(null);
  nodes = $state<HistoryNode[]>([]);
  device = $state<Device>('mobile');
  mode = $state<'bw' | 'full'>('bw'); // FULL-DESIGN is §15; the toggle is disabled
  selection = $state<Selection | null>(null);
  status = $state<Status>('idle');
  error = $state<string | null>(null);
  lastDiff = $state<SectionDiff | null>(null); // the last edit's section-id diff, marking untouched sections
  lastEditNode = $state<string | null>(null); // the node that diff belongs to

  constructor(init: StudioInit) {
    this.projectId = init.projectId;
    this.head = init.head;
    this.doc = init.doc;
    this.nodes = [...init.nodes];
  }

  // Generate (or edit, when HEAD holds a doc) from the current HEAD. Streaming
  // partials paint the canvas live; the final message moves HEAD and records the
  // untouched-section diff.
  async generate(intent: string, events: readonly EventInput[] = []): Promise<void> {
    if (intent.trim().length === 0 || this.status === 'streaming') return;
    this.status = 'streaming';
    this.error = null;
    this.selection = null;

    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ projectId: this.projectId, parentId: this.head, intent, events }),
    });
    if (response.body === null) {
      this.fail('no response stream');
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    for (;;) {
      // eslint-disable-next-line no-await-in-loop -- reading a stream is inherently sequential
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline: number;
      while ((newline = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (line.length > 0) this.consume(JSON.parse(line));
      }
    }
    if (this.status === 'streaming') this.status = 'idle'; // stream ended without a terminal frame
  }

  private consume(msg: { type: string; doc?: unknown; node?: HistoryNode; diff?: SectionDiff; message?: string }): void {
    if (msg.type === 'partial') {
      const doc = partialToDoc(msg.doc);
      if (doc !== null) this.doc = doc;
    } else if (msg.type === 'final' && msg.node !== undefined && msg.doc !== undefined) {
      this.doc = msg.doc as Doc;
      this.head = msg.node.id;
      this.lastDiff = msg.diff ?? null;
      this.lastEditNode = msg.node.intent_kind === 'edit' ? msg.node.id : null;
      this.nodes = [...this.nodes, msg.node];
      this.status = 'idle';
    } else if (msg.type === 'error') {
      this.fail(msg.message ?? 'generation failed');
    }
  }

  private fail(message: string): void {
    this.error = message;
    this.status = 'error';
  }

  // Rewind: move HEAD to any historical node and restore its exact document.
  async rewind(nodeId: string): Promise<void> {
    if (this.status === 'streaming') return;
    const response = await fetch('/api/head', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ projectId: this.projectId, nodeId }),
    });
    const body = (await response.json()) as { head: string; doc: Doc | null };
    this.head = body.head;
    this.doc = body.doc;
    this.selection = null;
    this.lastDiff = null;
    this.lastEditNode = null;
  }

  setDevice(device: Device): void {
    this.device = device;
  }

  select(nodeId: string): void {
    const path = this.doc === null ? null : breadcrumb(this.doc, nodeId);
    this.selection = path === null ? null : { nodeId, breadcrumb: path };
  }
}
