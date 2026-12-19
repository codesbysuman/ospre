/// <reference lib="webworker" />
import sqlite3InitModule from '@sqlite.org/sqlite-wasm'

interface SqliteDb {
  exec: (opts: {
    sql: string
    bind?: unknown[]
    rowMode?: 'object'
    callback?: (row: Record<string, unknown>) => void
  }) => void
}

let db: SqliteDb | null = null

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '[]',
  content_hash TEXT NOT NULL,
  raw_md TEXT NOT NULL,
  last_scroll_anchor TEXT NOT NULL DEFAULT '',
  open_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookmarks (
  id TEXT PRIMARY KEY,
  note_id TEXT NOT NULL,
  color_slot INTEGER NOT NULL,
  title TEXT NOT NULL,
  custom_title TEXT,
  anchor_text_estimate TEXT NOT NULL,
  heading TEXT NOT NULL DEFAULT '',
  approx_ratio REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS study_items (
  id TEXT PRIMARY KEY,
  note_id TEXT NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  custom_title TEXT,
  exact_text TEXT NOT NULL,
  heading TEXT NOT NULL DEFAULT '',
  note_content TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS recall_logs (
  id TEXT PRIMARY KEY,
  note_id TEXT NOT NULL,
  exact_text TEXT NOT NULL,
  heading TEXT NOT NULL DEFAULT '',
  input_mode TEXT NOT NULL,
  confidence TEXT NOT NULL,
  score INTEGER NOT NULL,
  is_high_confidence_error INTEGER NOT NULL DEFAULT 0,
  next_review_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS highlights (
  id TEXT PRIMARY KEY,
  note_id TEXT NOT NULL,
  exact_text TEXT NOT NULL,
  heading TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reader_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE VIRTUAL TABLE IF NOT EXISTS notes_fts USING fts5(
  note_id UNINDEXED,
  title,
  subject,
  tags,
  body
);
`

self.onmessage = async (event: MessageEvent) => {
  const { id, type, sql, bind } = event.data as {
    id: string
    type: 'INIT' | 'EXEC'
    sql?: string
    bind?: unknown[]
  }

  try {
    if (type === 'INIT') {
      const sqlite3 = await sqlite3InitModule()

      if ('opfs' in sqlite3 && sqlite3.oo1?.OpfsDb) {
        db = new sqlite3.oo1.OpfsDb('/ospre.sqlite3', 'c') as unknown as SqliteDb
      } else {
        throw new Error('OPFS not available in this browser context')
      }

      db.exec({ sql: SCHEMA_SQL })
      self.postMessage({ id, status: 'ok', payload: 'sqlite-opfs' })
      return
    }

    if (!db || !sql) {
      throw new Error('SQLite worker not initialized')
    }

    const rows: Record<string, unknown>[] = []
    db.exec({
      sql,
      bind: bind ?? [],
      rowMode: 'object',
      callback: (row) => rows.push(row),
    })

    self.postMessage({ id, status: 'ok', payload: rows })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown worker error'
    self.postMessage({ id, status: 'error', error: message })
  }
}
