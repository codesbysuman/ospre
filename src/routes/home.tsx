import { createFileRoute, Link } from '@tanstack/react-router'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import {
  Bookmark,
  BookOpen,
  Brain,
  FilePlus2,
  FolderOpen,
  Search,
  Trash2,
} from 'lucide-react'
import { dbClient } from '~/core/storage/db-client'
import { parseFrontmatter } from '~/core/markdown/frontmatter'
import { invalidateNoteCache } from '~/core/markdown/render'
import type { NoteRecord } from '~/core/storage/types'
import { ResponsiveDialog } from '~/components/Drawer/ResponsiveDialog'
import { MobileDock } from '~/components/AppShell/MobileDock'
import { PRIVATE_ROBOTS, canonicalLink, pageMeta } from '~/core/seo/site'

const ImportModal = lazy(() =>
  import('~/components/AppShell/ImportModal').then((m) => ({ default: m.ImportModal })),
)

export const Route = createFileRoute('/home')({
  head: () => ({
    meta: pageMeta({
      title: 'Your Library — Ospre',
      description:
        'Organize your local Markdown study notes by subject, filter by tag, and jump back into active recall reading.',
      path: '/home',
      robots: PRIVATE_ROBOTS,
    }),
    links: [canonicalLink('/home')],
  }),
  component: LibraryHomePage,
})

interface EnrichedNote extends NoteRecord {
  topic?: string
  source?: string
  bookmarkCount: number
  recallCount: number
  weakCount: number
}

function LibraryHomePage() {
  const [notes, setNotes] = useState<EnrichedNote[]>([])
  const [loading, setLoading] = useState(true)
  const [activeSubject, setActiveSubject] = useState<string>('All')
  const [query, setQuery] = useState('')
  const [importOpen, setImportOpen] = useState(false)
  const [importMounted, setImportMounted] = useState(false)
  const [noteToDelete, setNoteToDelete] = useState<EnrichedNote | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadLibrary = async () => {
    setLoading(true)
    const [rawNotes, allBookmarks, allLogs] = await Promise.all([
      dbClient.listNotes(),
      dbClient.listBookmarks(),
      dbClient.listRecallLogs(),
    ])

    const bmCounts = new Map<string, number>()
    for (const bm of allBookmarks) {
      bmCounts.set(bm.noteId, (bmCounts.get(bm.noteId) ?? 0) + 1)
    }

    const logCounts = new Map<string, { total: number; weak: number }>()
    for (const log of allLogs) {
      const cur = logCounts.get(log.noteId) ?? { total: 0, weak: 0 }
      cur.total += 1
      if (log.isHighConfidenceError || log.score < 50) cur.weak += 1
      logCounts.set(log.noteId, cur)
    }

    const enriched: EnrichedNote[] = rawNotes.map((note) => {
      const { frontmatter } = parseFrontmatter(note.rawMd)
      const stats = logCounts.get(note.id) ?? { total: 0, weak: 0 }
      return {
        ...note,
        subject: frontmatter.subject || note.subject || 'General',
        topic: frontmatter.topic,
        source: frontmatter.source,
        tags: frontmatter.tags,
        bookmarkCount: bmCounts.get(note.id) ?? 0,
        recallCount: stats.total,
        weakCount: stats.weak,
      }
    })
    setNotes(enriched)
    setLoading(false)
  }

  useEffect(() => {
    void loadLibrary()
  }, [])

  const subjects = useMemo(() => {
    const unique = Array.from(new Set(notes.map((n) => n.subject))).sort()
    return ['All', ...unique]
  }, [notes])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return notes.filter((note) => {
      if (activeSubject !== 'All' && note.subject !== activeSubject) return false
      if (!q) return true
      const hay = `${note.title} ${note.subject} ${note.topic ?? ''} ${note.tags.join(' ')} ${note.source ?? ''}`.toLowerCase()
      return hay.includes(q)
    })
  }, [notes, activeSubject, query])

  const grouped = useMemo(() => {
    const map = new Map<string, EnrichedNote[]>()
    for (const note of filtered) {
      const list = map.get(note.subject) ?? []
      list.push(note)
      map.set(note.subject, list)
    }
    return Array.from(map.entries())
  }, [filtered])

  const handleImport = async (rawMd: string) => {
    await dbClient.importNote(rawMd)
    await loadLibrary()
  }

  const handleConfirmDelete = async () => {
    if (!noteToDelete) return
    setDeleting(true)
    try {
      await dbClient.deleteNote(noteToDelete.id)
      invalidateNoteCache(noteToDelete.id)
      setNotes((prev) => prev.filter((n) => n.id !== noteToDelete.id))
      setNoteToDelete(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-text-primary">
      <header className="sticky top-0 z-20 flex h-12 items-center justify-between gap-3 border-b border-border-subtle bg-canvas/95 px-4 backdrop-blur-sm sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-1.5 text-sm font-semibold tracking-tight text-text-primary hover:text-accent"
            translate="no"
          >
            <BookOpen className="h-4 w-4 text-accent" aria-hidden="true" />
            <span>Ospre</span>
          </Link>
          <span className="h-4 w-px bg-border-subtle" aria-hidden="true" />
          <span className="text-xs font-medium text-text-secondary">Library</span>
        </div>

        {/* Top nav disabled for now while only Home exists */}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setImportMounted(true)
              setImportOpen(true)
            }}
            className="inline-flex h-7 items-center gap-1.5 rounded bg-accent px-2.5 text-xs font-semibold text-[#0b1116] hover:bg-(--accent-primary-hover)"
          >
            <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
            Import .md
          </button>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-6xl px-5 py-8 sm:px-6 lg:py-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Your Notes</h1>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-text-muted" aria-hidden="true" />
            <label htmlFor="library-filter" className="sr-only">
              Filter notes by title, subject, or tag
            </label>
            <input
              id="library-filter"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter notes or tags…"
              className="w-full rounded-md border border-border-subtle bg-surface py-1.5 pr-3 pl-8 text-xs text-text-primary placeholder:text-text-muted focus:border-accent"
            />
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Filter by subject"
          className="mt-6 flex flex-wrap items-center gap-1.5 border-b border-border-subtle pb-3"
        >
          {subjects.map((subject) => {
            const active = activeSubject === subject
            const count =
              subject === 'All' ? notes.length : notes.filter((n) => n.subject === subject).length
            return (
              <button
                key={subject}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveSubject(subject)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-(--accent-primary-muted) text-accent'
                    : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                }`}
              >
                {subject}{' '}
                <span className="ml-1 tabular-nums text-[11px] opacity-75">{count}</span>
              </button>
            )
          })}
        </div>

        {loading ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-busy="true">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-36 animate-pulse rounded-lg bg-surface" />
            ))}
          </div>
        ) : grouped.length === 0 ? (
          <div className="mt-10 rounded-lg border border-dashed border-border-strong bg-surface/40 p-10 text-center">
            <FolderOpen className="mx-auto mb-3 h-7 w-7 text-accent/80" aria-hidden="true" />
            {notes.length === 0 ? (
              <>
                <p className="text-sm font-semibold text-text-primary">Your library is empty</p>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-text-secondary">
                  Import a Markdown (.md) note or paste one directly to start reading, highlighting, and practicing Recall.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setImportMounted(true)
                    setImportOpen(true)
                  }}
                  className="mt-5 inline-flex items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-[#0b1116] hover:bg-(--accent-primary-hover)"
                >
                  <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Import your first note
                </button>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-text-primary">No matching notes</p>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-text-secondary">
                  No notes match your current search or subject filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setActiveSubject('All')
                  }}
                  className="mt-4 inline-flex items-center rounded-md border border-border-strong bg-surface px-3.5 py-1.5 text-xs font-medium text-text-primary hover:border-accent hover:text-accent"
                >
                  Clear filters
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="mt-8 space-y-10">
            {grouped.map(([subject, items]) => (
              <section key={subject} className="space-y-3">
                <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                  <h2 className="text-sm font-semibold text-text-primary">{subject}</h2>
                  <span className="text-xs tabular-nums text-text-muted">
                    {items.length} note{items.length === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((note) => (
                    <div
                      key={note.id}
                      className="group relative flex flex-col justify-between rounded-lg border border-border-subtle bg-surface p-4 transition-colors hover:border-accent/60 hover:bg-surface-hover"
                    >
                      <Link
                        to="/note/$noteId"
                        params={{ noteId: note.id }}
                        className="flex flex-1 flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-semibold leading-snug text-text-primary group-hover:text-accent">
                              {note.title}
                            </h3>
                            <span className="h-6 w-6 shrink-0" aria-hidden="true" />
                          </div>
                          {note.topic && note.topic !== note.title && (
                            <p className="mt-1 text-xs text-text-secondary">{note.topic}</p>
                          )}
                          {note.tags.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {note.tags.slice(0, 4).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded border border-border-subtle bg-canvas px-1.5 py-0.5 text-[10px] text-text-muted"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3 text-[11px] tabular-nums text-text-muted">
                          <div className="flex items-center gap-3">
                            <span className="inline-flex items-center gap-1" title="Bookmarks used">
                              <Bookmark className="h-3 w-3" aria-hidden="true" />
                              {note.bookmarkCount}/7
                            </span>
                            <span className="inline-flex items-center gap-1" title="Recall checks logged">
                              <Brain className="h-3 w-3" aria-hidden="true" />
                              {note.recallCount}
                            </span>
                          </div>
                          {note.weakCount > 0 ? (
                            <span className="text-(--hl-recall-miss)">
                              {note.weakCount} weak
                            </span>
                          ) : (
                            <span className="truncate max-w-[120px]" title={note.source ?? 'local'}>
                              {note.source ?? 'local'}
                            </span>
                          )}
                        </div>
                      </Link>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setNoteToDelete(note)
                        }}
                        title={`Delete “${note.title}”`}
                        aria-label={`Delete ${note.title}`}
                        className="absolute top-3 right-3 inline-flex h-7 w-7 items-center justify-center rounded text-text-muted opacity-80 transition-colors hover:bg-(--hl-recall-miss)/15 hover:text-(--hl-recall-miss) hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      {importMounted && (
        <Suspense fallback={null}>
          <ImportModal
            open={importOpen}
            onClose={() => setImportOpen(false)}
            onImport={handleImport}
          />
        </Suspense>
      )}
      <ResponsiveDialog
        open={noteToDelete !== null}
        title="Delete note?"
        ariaLabel="Confirm note deletion"
        onClose={() => {
          if (!deleting) setNoteToDelete(null)
        }}
      >
        <div className="space-y-4">
          <div className="rounded-md border border-(--hl-recall-miss)/40 bg-(--hl-recall-miss)/10 p-3 text-xs leading-relaxed text-text-primary">
            This will permanently delete{' '}
            <strong className="font-semibold text-(--hl-recall-miss)">
              “{noteToDelete?.title}”
            </strong>{' '}
            along with all its highlights, bookmarks, and recall history on this device. This cannot be undone.
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setNoteToDelete(null)}
              className="rounded-md border border-border-strong bg-canvas px-3.5 py-2 text-xs font-medium text-text-primary hover:bg-surface-hover disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
              className="inline-flex items-center gap-1.5 rounded-md bg-(--hl-recall-miss) px-3.5 py-2 text-xs font-semibold text-[#111317] hover:opacity-90 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              {deleting ? 'Deleting…' : 'Delete note'}
            </button>
          </div>
        </div>
      </ResponsiveDialog>

      <MobileDock />
    </div>
  )
}
