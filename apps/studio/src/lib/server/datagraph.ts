// The DAG API over the append-only store (SPEC.md §8). Pure functions taking a
// `DB` — the app injects `defaultDb()`, tests inject `:memory:`. Every document
// write passes `parseDoc` and is content-addressed, so identical states dedupe to
// one `docs` row and an invalid document is never persisted.
import { createHash } from 'node:crypto';
import { canonicalize, parseDoc } from '@makeanything/dsl';
import type { Doc } from '@makeanything/dsl';
import { ulid } from 'ulid';
import type { DB } from './db.ts';

export type Author = 'model' | 'user';
export type IntentKind = 'generate' | 'edit' | 'style' | 'manual-op' | 'import';

export interface NodeRow {
  readonly id: string;
  readonly project_id: string;
  readonly parent_id: string | null;
  readonly author: Author;
  readonly intent_kind: IntentKind;
  readonly intent: string;
  readonly model_notes: string | null;
  readonly doc_hash: string;
  readonly created_at: number;
}

export interface EventInput {
  readonly kind: string;
  readonly payload: string;
}

export interface EventRow extends EventInput {
  readonly node_id: string;
  readonly seq: number;
}

export interface AppendArgs {
  readonly projectId: string;
  readonly parentId: string | null;
  readonly author: Author;
  readonly intentKind: IntentKind;
  readonly intent: string;
  readonly doc: Doc;
  readonly modelNotes?: string;
  readonly events?: readonly EventInput[];
  readonly now: number;
}

export function hashDoc(doc: Doc): string {
  return createHash('sha256').update(canonicalize(doc)).digest('hex');
}

export function createProject(db: DB, title: string, now: number): { id: string } {
  const id = ulid();
  db.prepare('INSERT INTO projects (id, title, head_node_id, created_at) VALUES (?, ?, NULL, ?)').run(id, title, now);
  return { id };
}

// Append a change and advance HEAD to it. The whole write is one transaction: the
// document lands (deduped), the node lands, its event sidecar lands, HEAD moves.
export function appendNode(db: DB, args: AppendArgs): NodeRow {
  const doc = parseDoc(args.doc); // the gate — an invalid doc throws before any write
  const hash = hashDoc(doc);
  const json = canonicalize(doc);
  const id = ulid();

  const insertDoc = db.prepare('INSERT OR IGNORE INTO docs (hash, json, created_at) VALUES (?, ?, ?)');
  const insertNode = db.prepare(
    `INSERT INTO nodes (id, project_id, parent_id, author, intent_kind, intent, model_notes, doc_hash, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertEvent = db.prepare('INSERT INTO events (node_id, seq, kind, payload) VALUES (?, ?, ?, ?)');
  const moveHead = db.prepare('UPDATE projects SET head_node_id = ? WHERE id = ?');

  db.transaction(() => {
    insertDoc.run(hash, json, args.now);
    insertNode.run(id, args.projectId, args.parentId, args.author, args.intentKind, args.intent, args.modelNotes ?? null, hash, args.now);
    args.events?.forEach((event, seq) => insertEvent.run(id, seq, event.kind, event.payload));
    moveHead.run(id, args.projectId);
  })();

  return getNode(db, id) as NodeRow;
}

export function getNode(db: DB, id: string): NodeRow | null {
  return (db.prepare('SELECT * FROM nodes WHERE id = ?').get(id) as NodeRow | undefined) ?? null;
}

export function getProject(db: DB, id: string): { id: string; title: string; head_node_id: string | null } | null {
  return (db.prepare('SELECT id, title, head_node_id FROM projects WHERE id = ?').get(id) as
    | { id: string; title: string; head_node_id: string | null }
    | undefined) ?? null;
}

export function getHead(db: DB, projectId: string): string | null {
  const row = db.prepare('SELECT head_node_id FROM projects WHERE id = ?').get(projectId) as
    | { head_node_id: string | null }
    | undefined;
  return row?.head_node_id ?? null;
}

export function getDoc(db: DB, hash: string): Doc | null {
  const row = db.prepare('SELECT json FROM docs WHERE hash = ?').get(hash) as { json: string } | undefined;
  return row === undefined ? null : parseDoc(JSON.parse(row.json));
}

// The document a node points at — what a rewind to that node restores.
export function getDocForNode(db: DB, nodeId: string): Doc | null {
  const node = getNode(db, nodeId);
  return node === null ? null : getDoc(db, node.doc_hash);
}

// Rewind: point HEAD at any node in the project. The node must exist and belong
// to the project; no document is copied — HEAD is just a pointer.
export function setHead(db: DB, projectId: string, nodeId: string): void {
  const node = getNode(db, nodeId);
  if (node === null || node.project_id !== projectId) {
    throw new Error(`setHead: node ${nodeId} is not in project ${projectId}`);
  }
  db.prepare('UPDATE projects SET head_node_id = ? WHERE id = ?').run(nodeId, projectId);
}

export function listNodes(db: DB, projectId: string): NodeRow[] {
  return db.prepare('SELECT * FROM nodes WHERE project_id = ? ORDER BY created_at, id').all(projectId) as NodeRow[];
}

export function getEvents(db: DB, nodeId: string): EventRow[] {
  return db.prepare('SELECT * FROM events WHERE node_id = ? ORDER BY seq').all(nodeId) as EventRow[];
}

// v1 is single-project: reuse the latest project, or create the first one. The
// studio always has exactly one workspace to open into.
export function ensureProject(db: DB, now: number): string {
  const row = db.prepare('SELECT id FROM projects ORDER BY created_at DESC, id DESC LIMIT 1').get() as { id: string } | undefined;
  return row?.id ?? createProject(db, 'Untitled', now).id;
}
