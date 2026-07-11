// The append-only SQLite datagraph (SPEC.md §8). One file, WAL mode, in-process.
// Append-only is not a convention here — it is enforced by triggers, so a stray
// UPDATE/DELETE on `nodes`/`docs` aborts at the engine. Only `projects.head_node_id`
// moves (the HEAD pointer); everything else grows forever.
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import Database from 'better-sqlite3';

export type DB = Database.Database;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS projects (
  id           TEXT PRIMARY KEY,
  title        TEXT NOT NULL,
  head_node_id TEXT,
  created_at   INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS docs (
  hash       TEXT PRIMARY KEY,            -- sha256(canonicalize(doc))
  json       TEXT NOT NULL,               -- canonical JSON string
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS nodes (
  id          TEXT PRIMARY KEY,           -- ulid, lexicographically time-ordered
  project_id  TEXT NOT NULL REFERENCES projects(id),
  parent_id   TEXT REFERENCES nodes(id),  -- NULL = root
  author      TEXT NOT NULL CHECK (author IN ('model','user')),
  intent_kind TEXT NOT NULL CHECK (intent_kind IN
                ('generate','edit','style','manual-op','import')),
  intent      TEXT NOT NULL,              -- prompt text or op JSON, verbatim
  model_notes TEXT,
  doc_hash    TEXT NOT NULL REFERENCES docs(hash),
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS nodes_by_project ON nodes(project_id, created_at, id);

CREATE TABLE IF NOT EXISTS events (
  node_id TEXT NOT NULL REFERENCES nodes(id),
  seq     INTEGER NOT NULL,
  kind    TEXT NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY (node_id, seq)
);

-- Append-only guards, load-bearing in the schema itself.
CREATE TRIGGER IF NOT EXISTS nodes_no_update BEFORE UPDATE ON nodes
  BEGIN SELECT RAISE(ABORT, 'nodes is append-only'); END;
CREATE TRIGGER IF NOT EXISTS nodes_no_delete BEFORE DELETE ON nodes
  BEGIN SELECT RAISE(ABORT, 'nodes is append-only'); END;
CREATE TRIGGER IF NOT EXISTS docs_no_update BEFORE UPDATE ON docs
  BEGIN SELECT RAISE(ABORT, 'docs is append-only'); END;
CREATE TRIGGER IF NOT EXISTS docs_no_delete BEFORE DELETE ON docs
  BEGIN SELECT RAISE(ABORT, 'docs is append-only'); END;
`;

// Factory — every caller injects its own path so tests use `:memory:` and the app
// uses a WAL file. WAL is skipped for in-memory databases (it needs a real file).
export function openDatabase(path: string, opts: { wal?: boolean } = {}): DB {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path);
  if ((opts.wal ?? true) && path !== ':memory:') db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA);
  return db;
}

let singleton: DB | null = null;

// The one process-wide database, opened lazily so importing this module never
// touches the disk (the unit tests open their own `:memory:` instances instead).
export function defaultDb(): DB {
  if (singleton === null) {
    const path = process.env.MA_DB_PATH ?? resolve('data/makeanything.db');
    singleton = openDatabase(path);
  }
  return singleton;
}
