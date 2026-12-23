import { computeContentHash } from '~/core/markdown/hash'
import { deriveNoteTitle, parseFrontmatter } from '~/core/markdown/frontmatter'
import { findNextAvailableSlot, clampRatio } from '~/core/spacing/bookmarks'
import { matchesPlainQuery, sanitizeFtsQuery } from './search-sanitize'
import {
  DEFAULT_READER_SETTINGS,
  type BookmarkRecord,
  type HighlightRecord,
  type NoteRecord,
  type ReaderSettings,
  type RecallLogRecord,
  type SearchHit,
  type StorageBackendKind,
  type StudyItemRecord,
} from './types'

const LS_KEY = 'ospre-local-store-v1'
const LEGACY_SAMPLE_NOTE_IDS = new Set(['bio-cell-04', 'study-retrieval-01'])

interface StoreSnapshot {
  notes: NoteRecord[]
  bookmarks: BookmarkRecord[]
  highlights: HighlightRecord[]
  studyItems: StudyItemRecord[]
  recallLogs: RecallLogRecord[]
  settings: ReaderSettings
}

class OspreDbClient {
  private worker: Worker | null = null
  private initPromise: Promise<StorageBackendKind> | null = null
  private backend: StorageBackendKind = 'local-fallback'
  private snapshot: StoreSnapshot = {
    notes: [],
    bookmarks: [],
    highlights: [],
    studyItems: [],
    recallLogs: [],
    settings: { ...DEFAULT_READER_SETTINGS, colors: { ...DEFAULT_READER_SETTINGS.colors } },
  }

  getBackendKind(): StorageBackendKind {
    return this.backend
  }

  async init(): Promise<StorageBackendKind> {
    if (typeof window === 'undefined') return 'local-fallback'
    if (this.initPromise) return this.initPromise

    this.initPromise = this.bootstrap()
    return this.initPromise
  }

  private async bootstrap(): Promise<StorageBackendKind> {
    // Load local snapshot first for instant offline rendering
    this.loadLocalSnapshot()

    // Try upgrading to SQLite WASM + OPFS Web Worker when crossOriginIsolated
    if (typeof Worker !== 'undefined' && typeof navigator !== 'undefined' && 'storage' in navigator) {
      try {
        const worker = new Worker(
          new URL('../../workers/sqlite.worker.ts', import.meta.url),
          { type: 'module' },
        )
        const result = await new Promise<string>((resolve, reject) => {
          const timer = window.setTimeout(() => reject(new Error('SQLite init timeout')), 3500)
          worker.onmessage = (e) => {
            window.clearTimeout(timer)
            if (e.data.status === 'ok') resolve(String(e.data.payload))
            else reject(new Error(String(e.data.error)))
          }
          worker.onerror = (err) => {
            window.clearTimeout(timer)
            reject(err)
          }
          worker.postMessage({ id: 'init', type: 'INIT' })
        })

        if (result === 'sqlite-opfs') {
          this.worker = worker
          this.backend = 'sqlite-opfs'
          await this.syncFromSqlite()
          return this.backend
        }
      } catch {
        // Fallback gracefully to localStorage-backed state
        this.backend = 'local-fallback'
      }
    }

    return this.backend
  }

  private execWorker(sql: string, bind: unknown[] = []): Promise<Record<string, unknown>[]> {
    return new Promise((resolve, reject) => {
      if (!this.worker) {
        reject(new Error('No SQLite worker active'))
        return
      }
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      const handler = (e: MessageEvent) => {
        if (e.data.id !== id) return
        this.worker?.removeEventListener('message', handler)
        if (e.data.status === 'ok') resolve(e.data.payload as Record<string, unknown>[])
        else reject(new Error(String(e.data.error)))
      }
      this.worker.addEventListener('message', handler)
      this.worker.postMessage({ id, type: 'EXEC', sql, bind })
    })
  }

  private async syncFromSqlite(): Promise<void> {
    const rows = await this.execWorker('SELECT * FROM notes ORDER BY updated_at DESC')
    const notes: NoteRecord[] = []
    for (const r of rows) {
      const id = String(r.id)
      if (LEGACY_SAMPLE_NOTE_IDS.has(id)) {
        for (const table of ['notes', 'notes_fts', 'bookmarks', 'highlights', 'study_items', 'recall_logs']) {
          const key = table === 'notes' ? 'id' : 'note_id'
          await this.execWorker(`DELETE FROM ${table} WHERE ${key} = ?`, [id])
        }
        continue
      }
      notes.push({
        id,
        title: String(r.title),
        subject: String(r.subject ?? ''),
        tags: JSON.parse(String(r.tags ?? '[]')) as string[],
        contentHash: String(r.content_hash),
        rawMd: String(r.raw_md),
        lastScrollAnchor: String(r.last_scroll_anchor ?? ''),
        openCount: Number(r.open_count ?? 0),
        updatedAt: String(r.updated_at),
      })
    }
    if (notes.length > 0) {
      this.snapshot.notes = notes
      this.persistLocalSnapshot()
    } else if (this.snapshot.notes.length > 0) {
      for (const note of this.snapshot.notes) {
        await this.upsertNoteInSqlite(note)
      }
    }
  }

  private async upsertNoteInSqlite(note: NoteRecord): Promise<void> {
    if (!this.worker) return
    await this.execWorker(
      `INSERT INTO notes (id, title, subject, tags, content_hash, raw_md, last_scroll_anchor, open_count, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title=excluded.title,
         subject=excluded.subject,
         tags=excluded.tags,
         content_hash=excluded.content_hash,
         raw_md=excluded.raw_md,
         last_scroll_anchor=excluded.last_scroll_anchor,
         open_count=excluded.open_count,
         updated_at=excluded.updated_at`,
      [
        note.id,
        note.title,
        note.subject,
        JSON.stringify(note.tags),
        note.contentHash,
        note.rawMd,
        note.lastScrollAnchor,
        note.openCount,
        note.updatedAt,
      ],
    )
    await this.execWorker('DELETE FROM notes_fts WHERE note_id = ?', [note.id])
    const { body } = parseFrontmatter(note.rawMd)
    await this.execWorker(
      'INSERT INTO notes_fts (note_id, title, subject, tags, body) VALUES (?, ?, ?, ?, ?)',
      [note.id, note.title, note.subject, note.tags.join(' '), body],
    )
  }

  private loadLocalSnapshot(): void {
    if (typeof window === 'undefined') return
    try {
      const raw = window.localStorage.getItem(LS_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as Partial<StoreSnapshot>
      const isLegacyNote = (id: string | undefined) => id !== undefined && LEGACY_SAMPLE_NOTE_IDS.has(id)
      const notes = (Array.isArray(parsed.notes) ? parsed.notes : []).filter((n) => !isLegacyNote(n.id))
      const bookmarks = (Array.isArray(parsed.bookmarks) ? parsed.bookmarks : []).filter((b) => !isLegacyNote(b.noteId))
      const highlights = (Array.isArray(parsed.highlights) ? parsed.highlights : []).filter((h) => !isLegacyNote(h.noteId))
      const studyItems = (Array.isArray(parsed.studyItems) ? parsed.studyItems : []).filter((i) => !isLegacyNote(i.noteId))
      const recallLogs = (Array.isArray(parsed.recallLogs) ? parsed.recallLogs : []).filter((l) => !isLegacyNote(l.noteId))
      this.snapshot = {
        notes,
        bookmarks,
        highlights,
        studyItems,
        recallLogs,
        settings: parsed.settings
          ? {
              ...DEFAULT_READER_SETTINGS,
              ...parsed.settings,
              colors: { ...DEFAULT_READER_SETTINGS.colors, ...parsed.settings.colors },
            }
          : { ...DEFAULT_READER_SETTINGS, colors: { ...DEFAULT_READER_SETTINGS.colors } },
      }
      const removedSamples =
        notes.length !== (parsed.notes?.length ?? 0) ||
        bookmarks.length !== (parsed.bookmarks?.length ?? 0) ||
        highlights.length !== (parsed.highlights?.length ?? 0) ||
        studyItems.length !== (parsed.studyItems?.length ?? 0) ||
        recallLogs.length !== (parsed.recallLogs?.length ?? 0)
      if (removedSamples) this.persistLocalSnapshot()
    } catch {
      // Corrupt cache ignored gracefully
    }
  }

  private persistLocalSnapshot(): void {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(LS_KEY, JSON.stringify(this.snapshot))
    } catch {
      // Storage quota full ignored safely
    }
  }

  async listNotes(): Promise<NoteRecord[]> {
    await this.init()
    return [...this.snapshot.notes]
  }

  async importNote(rawMd: string, customId?: string): Promise<NoteRecord> {
    await this.init()
    const { frontmatter } = parseFrontmatter(rawMd)
    const id = customId ?? frontmatter.id ?? `note-${Date.now().toString(36)}`
    const note: NoteRecord = {
      id,
      title: deriveNoteTitle(rawMd),
      subject: frontmatter.subject ?? 'General',
      tags: frontmatter.tags,
      contentHash: await computeContentHash(rawMd),
      rawMd, // Stored byte-for-byte untouched
      lastScrollAnchor: '',
      openCount: 0,
      updatedAt: new Date().toISOString(),
    }
    const existingIdx = this.snapshot.notes.findIndex((n) => n.id === id)
    if (existingIdx >= 0) this.snapshot.notes[existingIdx] = note
    else this.snapshot.notes.unshift(note)
    this.persistLocalSnapshot()
    await this.upsertNoteInSqlite(note).catch(() => {})
    return note
  }

  async updateNoteSource(noteId: string, rawMd: string): Promise<{ note: NoteRecord; changed: boolean }> {
    await this.init()
    const existing = this.snapshot.notes.find((n) => n.id === noteId)
    if (!existing) throw new Error(`Note not found: ${noteId}`)
    const nextHash = await computeContentHash(rawMd)
    if (nextHash === existing.contentHash) {
      return { note: existing, changed: false }
    }
    const { frontmatter } = parseFrontmatter(rawMd)
    const updated: NoteRecord = {
      ...existing,
      title: deriveNoteTitle(rawMd, existing.title),
      subject: frontmatter.subject ?? existing.subject,
      tags: frontmatter.tags,
      contentHash: nextHash,
      rawMd,
      updatedAt: new Date().toISOString(),
    }
    this.snapshot.notes = this.snapshot.notes.map((n) => (n.id === noteId ? updated : n))
    this.persistLocalSnapshot()
    await this.upsertNoteInSqlite(updated).catch(() => {})
    return { note: updated, changed: true }
  }

  async recordNoteOpen(noteId: string): Promise<NoteRecord | undefined> {
    await this.init()
    const target = this.snapshot.notes.find((n) => n.id === noteId)
    if (!target) return undefined
    target.openCount += 1
    this.persistLocalSnapshot()
    return { ...target }
  }

  async saveScrollAnchor(noteId: string, anchor: string): Promise<void> {
    await this.init()
    const target = this.snapshot.notes.find((n) => n.id === noteId)
    if (!target) return
    target.lastScrollAnchor = anchor
    this.persistLocalSnapshot()
  }

  async listBookmarks(noteId?: string): Promise<BookmarkRecord[]> {
    await this.init()
    const items = noteId
      ? this.snapshot.bookmarks.filter((b) => b.noteId === noteId)
      : [...this.snapshot.bookmarks]
    return items.sort((a, b) => a.colorSlot - b.colorSlot)
  }

  async addBookmark(input: {
    noteId: string
    title: string
    anchorTextEstimate: string
    heading: string
    approxRatio: number
  }): Promise<BookmarkRecord> {
    await this.init()
    const current = this.snapshot.bookmarks.filter((b) => b.noteId === input.noteId)
    const nextSlot =
      findNextAvailableSlot(current.map((b) => b.colorSlot)) ??
      (((current.length % 7) + 1) as BookmarkRecord['colorSlot'])
    const bookmark: BookmarkRecord = {
      id: `bm-${Date.now().toString(36)}-${nextSlot}`,
      noteId: input.noteId,
      colorSlot: nextSlot,
      title: input.title,
      customTitle: null,
      anchorTextEstimate: input.anchorTextEstimate,
      heading: input.heading,
      approxRatio: clampRatio(input.approxRatio),
      createdAt: new Date().toISOString(),
    }
    this.snapshot.bookmarks.push(bookmark)
    this.persistLocalSnapshot()
    return bookmark
  }

  async updateBookmark(
    bookmarkId: string,
    patch: Partial<Pick<BookmarkRecord, 'customTitle' | 'anchorTextEstimate' | 'heading' | 'approxRatio'>>,
  ): Promise<void> {
    await this.init()
    this.snapshot.bookmarks = this.snapshot.bookmarks.map((b) =>
      b.id === bookmarkId
        ? {
            ...b,
            ...patch,
            approxRatio:
              patch.approxRatio !== undefined ? clampRatio(patch.approxRatio) : b.approxRatio,
          }
        : b,
    )
    this.persistLocalSnapshot()
  }

  async deleteBookmark(bookmarkId: string): Promise<void> {
    await this.init()
    this.snapshot.bookmarks = this.snapshot.bookmarks.filter((b) => b.id !== bookmarkId)
    this.persistLocalSnapshot()
  }

  async listHighlights(noteId: string): Promise<HighlightRecord[]> {
    await this.init()
    return this.snapshot.highlights
      .filter((h) => h.noteId === noteId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }

  async addHighlight(input: Omit<HighlightRecord, 'id' | 'createdAt'>): Promise<HighlightRecord> {
    await this.init()
    const clean = input.exactText.trim()
    const hasOffsets =
      typeof input.startOffset === 'number' && typeof input.endOffset === 'number'
    const existing = this.snapshot.highlights.find((h) => {
      if (h.noteId !== input.noteId) return false
      if (hasOffsets && typeof h.startOffset === 'number' && typeof h.endOffset === 'number') {
        return h.startOffset === input.startOffset && h.endOffset === input.endOffset
      }
      return h.exactText.toLowerCase() === clean.toLowerCase()
    })
    if (existing) {
      existing.color = input.color
      existing.heading = input.heading || existing.heading
      if (hasOffsets) {
        existing.startOffset = input.startOffset
        existing.endOffset = input.endOffset
        existing.prefix = input.prefix
        existing.suffix = input.suffix
      }
      this.persistLocalSnapshot()
      return { ...existing }
    }

    const record: HighlightRecord = {
      ...input,
      exactText: clean,
      id: `hl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: new Date().toISOString(),
    }
    this.snapshot.highlights.unshift(record)
    this.persistLocalSnapshot()
    return record
  }

  async deleteHighlight(highlightId: string): Promise<void> {
    await this.init()
    this.snapshot.highlights = this.snapshot.highlights.filter((h) => h.id !== highlightId)
    this.persistLocalSnapshot()
  }

  async listStudyItems(noteId?: string): Promise<StudyItemRecord[]> {
    await this.init()
    const items = noteId
      ? this.snapshot.studyItems.filter((i) => i.noteId === noteId)
      : this.snapshot.studyItems
    return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }

  async addStudyItem(input: Omit<StudyItemRecord, 'id' | 'createdAt' | 'customTitle'>): Promise<StudyItemRecord> {
    await this.init()
    const item: StudyItemRecord = {
      ...input,
      id: `si-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      customTitle: null,
      createdAt: new Date().toISOString(),
    }
    this.snapshot.studyItems.unshift(item)
    this.persistLocalSnapshot()
    return item
  }

  async deleteStudyItem(itemId: string): Promise<void> {
    await this.init()
    this.snapshot.studyItems = this.snapshot.studyItems.filter((i) => i.id !== itemId)
    this.persistLocalSnapshot()
  }

  async listRecallLogs(noteId?: string): Promise<RecallLogRecord[]> {
    await this.init()
    const logs = noteId
      ? this.snapshot.recallLogs.filter((l) => l.noteId === noteId)
      : this.snapshot.recallLogs
    return [...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }

  async addRecallLog(input: Omit<RecallLogRecord, 'id' | 'createdAt'>): Promise<RecallLogRecord> {
    await this.init()
    const log: RecallLogRecord = {
      ...input,
      id: `rl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: new Date().toISOString(),
    }
    this.snapshot.recallLogs.unshift(log)
    this.persistLocalSnapshot()
    return log
  }

  async getSettings(): Promise<ReaderSettings> {
    await this.init()
    return {
      ...this.snapshot.settings,
      colors: { ...this.snapshot.settings.colors },
    }
  }

  async saveSettings(settings: ReaderSettings): Promise<void> {
    await this.init()
    this.snapshot.settings = {
      ...settings,
      colors: { ...settings.colors },
    }
    this.persistLocalSnapshot()
  }

  async searchNotes(rawQuery: string): Promise<SearchHit[]> {
    await this.init()
    const trimmed = rawQuery.trim()
    if (!trimmed) return []

    if (this.worker) {
      const ftsQuery = sanitizeFtsQuery(trimmed)
      if (!ftsQuery) return []
      try {
        const rows = await this.execWorker(
          `SELECT note_id, title, subject, snippet(notes_fts, 4, '', '', '…', 18) AS snippet
           FROM notes_fts
           WHERE notes_fts MATCH ?
           LIMIT 20`,
          [ftsQuery],
        )
        return rows.map((r) => ({
          noteId: String(r.note_id),
          title: String(r.title),
          subject: String(r.subject ?? ''),
          snippet: String(r.snippet ?? ''),
        }))
      } catch {
        // Fall through cleanly to local plain matcher
      }
    }

    const hits: SearchHit[] = []
    for (const note of this.snapshot.notes) {
      const haystack = `${note.title}\n${note.subject}\n${note.tags.join(' ')}\n${note.rawMd}`
      if (!matchesPlainQuery(haystack, trimmed)) continue
      const { body } = parseFrontmatter(note.rawMd)
      const lowerBody = body.toLowerCase()
      const firstWord = trimmed
        .replace(/["'()*^:~]/g, ' ')
        .split(/\s+/)
        .find((t) => t.length > 0 && !/^(and|or|not)$/i.test(t))
        ?.toLowerCase() ?? ''
      const idx = firstWord ? lowerBody.indexOf(firstWord) : 0
      const start = Math.max(0, idx - 45)
      const snippet =
        (start > 0 ? '…' : '') +
        body.slice(start, start + 140).replace(/\s+/g, ' ').trim() +
        (start + 140 < body.length ? '…' : '')

      hits.push({
        noteId: note.id,
        title: note.title,
        subject: note.subject,
        snippet,
      })
    }
    return hits
  }
}

export const dbClient = new OspreDbClient()
