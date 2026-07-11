import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { canonicalize } from '@makeanything/dsl';
import type { Doc } from '@makeanything/dsl';
import { FIXTURES_BY_ROLE } from '@makeanything/dsl/fixtures';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from './db.ts';
import type { DB } from './db.ts';
import { appendNode, createProject, getDoc, getDocForNode, getEvents, getHead, hashDoc, listNodes, setHead } from './datagraph.ts';

const hero = FIXTURES_BY_ROLE.hero;
const pricing = FIXTURES_BY_ROLE.pricing;

function fresh(): DB {
  return openDatabase(':memory:');
}

// A distinct-but-valid doc, so dedup vs non-dedup are both exercised.
function edited(doc: Doc): Doc {
  return { ...doc, title: `${doc.title} (edited)` };
}

describe('datagraph — append-only content-addressed history', () => {
  it('appends a root generation and advances HEAD', () => {
    const db = fresh();
    const { id: project } = createProject(db, 'Test', 1);
    const node = appendNode(db, {
      projectId: project,
      parentId: null,
      author: 'model',
      intentKind: 'generate',
      intent: 'a hero',
      doc: hero,
      now: 2,
    });
    expect(node.parent_id).toBeNull();
    expect(getHead(db, project)).toBe(node.id);
    expect(getDocForNode(db, node.id)).toEqual(hero);
  });

  it('dedupes semantically identical documents to one docs row', () => {
    const db = fresh();
    const { id: project } = createProject(db, 'Test', 1);
    const a = appendNode(db, { projectId: project, parentId: null, author: 'model', intentKind: 'generate', intent: 'v1', doc: hero, now: 2 });
    const b = appendNode(db, { projectId: project, parentId: a.id, author: 'user', intentKind: 'edit', intent: 'again', doc: hero, now: 3 });
    expect(a.doc_hash).toBe(b.doc_hash);
    expect(db.prepare('SELECT count(*) AS n FROM docs').get()).toEqual({ n: 1 });
  });

  it('never persists an invalid document', () => {
    const db = fresh();
    const { id: project } = createProject(db, 'Test', 1);
    const bad = { version: 1, title: 'broken', sections: [{ kind: 'nope' }] } as unknown as Doc;
    expect(() => appendNode(db, { projectId: project, parentId: null, author: 'model', intentKind: 'generate', intent: 'x', doc: bad, now: 2 })).toThrow();
    expect(db.prepare('SELECT count(*) AS n FROM docs').get()).toEqual({ n: 0 });
    expect(db.prepare('SELECT count(*) AS n FROM nodes').get()).toEqual({ n: 0 });
  });

  it('rewinds then branches, keeping every node queryable', () => {
    const db = fresh();
    const { id: project } = createProject(db, 'Test', 1);
    const a = appendNode(db, { projectId: project, parentId: null, author: 'model', intentKind: 'generate', intent: 'A', doc: hero, now: 2 });
    const b = appendNode(db, { projectId: project, parentId: a.id, author: 'user', intentKind: 'edit', intent: 'B', doc: edited(hero), now: 3 });
    const c = appendNode(db, { projectId: project, parentId: b.id, author: 'user', intentKind: 'edit', intent: 'C', doc: pricing, now: 4 });

    setHead(db, project, a.id); // rewind to root
    expect(getDocForNode(db, getHead(db, project) as string)).toEqual(hero);

    const d = appendNode(db, { projectId: project, parentId: a.id, author: 'model', intentKind: 'generate', intent: 'D', doc: edited(pricing), now: 5 });
    expect(d.parent_id).toBe(a.id); // fork off the root
    const ids = listNodes(db, project).map((n) => n.id);
    expect(ids).toEqual([a.id, b.id, c.id, d.id]); // original descendants survive the branch
  });

  it('records the event sidecar and adds exactly one node', () => {
    const db = fresh();
    const { id: project } = createProject(db, 'Test', 1);
    const node = appendNode(db, {
      projectId: project,
      parentId: null,
      author: 'user',
      intentKind: 'generate',
      intent: 'typed prompt',
      doc: hero,
      events: [
        { kind: 'keystroke', payload: 'a hero se' },
        { kind: 'keystroke', payload: 'a hero section' },
        { kind: 'submit', payload: 'a hero section' },
      ],
      now: 2,
    });
    expect(getEvents(db, node.id).map((e) => e.kind)).toEqual(['keystroke', 'keystroke', 'submit']);
    expect(db.prepare('SELECT count(*) AS n FROM nodes').get()).toEqual({ n: 1 });
  });

  it('enforces append-only at the engine', () => {
    const db = fresh();
    const { id: project } = createProject(db, 'Test', 1);
    const node = appendNode(db, { projectId: project, parentId: null, author: 'model', intentKind: 'generate', intent: 'A', doc: hero, now: 2 });
    expect(() => db.prepare("UPDATE nodes SET intent = 'tampered' WHERE id = ?").run(node.id)).toThrow(/append-only/);
    expect(() => db.prepare('DELETE FROM nodes WHERE id = ?').run(node.id)).toThrow(/append-only/);
    expect(() => db.prepare('DELETE FROM docs WHERE hash = ?').run(node.doc_hash)).toThrow(/append-only/);
  });

  it('content hash matches canonicalize+sha256', () => {
    const db = fresh();
    const { id: project } = createProject(db, 'Test', 1);
    const node = appendNode(db, { projectId: project, parentId: null, author: 'model', intentKind: 'generate', intent: 'A', doc: hero, now: 2 });
    expect(node.doc_hash).toBe(hashDoc(hero));
    expect(getDoc(db, node.doc_hash)).toEqual(hero);
    expect(canonicalize(getDoc(db, node.doc_hash) as Doc)).toBe(canonicalize(hero));
  });
});

const dbFiles: string[] = [];
afterEach(() => {
  dbFiles.length = 0;
});

describe('datagraph — persistence across restart', () => {
  it('restores the full DAG and HEAD from the SQLite file', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'ma-db-')), 'makeanything.db');
    dbFiles.push(path);

    const first = openDatabase(path);
    const { id: project } = createProject(first, 'Persisted', 1);
    const a = appendNode(first, { projectId: project, parentId: null, author: 'model', intentKind: 'generate', intent: 'A', doc: hero, now: 2 });
    const b = appendNode(first, { projectId: project, parentId: a.id, author: 'user', intentKind: 'edit', intent: 'B', doc: pricing, now: 3 });
    setHead(first, project, a.id);
    first.close();

    const second = openDatabase(path);
    expect(getHead(second, project)).toBe(a.id);
    expect(listNodes(second, project).map((n) => n.id)).toEqual([a.id, b.id]);
    expect(getDocForNode(second, b.id)).toEqual(pricing);
    second.close();
  });
});
