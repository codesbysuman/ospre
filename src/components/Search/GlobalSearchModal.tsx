import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { FileText, Search, X } from 'lucide-react'
import { dbClient } from '~/core/storage/db-client'
import type { SearchHit } from '~/core/storage/types'

interface GlobalSearchModalProps {
  open: boolean
  onClose: () => void
  onSelectNote: (noteId: string, query: string) => void
  onOpenFindInNote: () => void
}

export function GlobalSearchModal({
  open,
  onClose,
  onSelectNote,
  onOpenFindInNote,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<SearchHit[]>([])
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    if (!open) return
    const trimmed = query.trim()
    if (!trimmed) {
      setHits([])
      return
    }
    let active = true
    setSearching(true)
    dbClient.searchNotes(trimmed).then((results) => {
      if (!active) return
      setHits(results)
      setSearching(false)
    })
    return () => {
      active = false
    }
  }, [query, open])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 p-4 pt-20 backdrop-blur-[2px]"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Global note search"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-lg border border-border-strong bg-surface shadow-2xl overscroll-contain"
          >
            <div className="flex items-center gap-2 border-b border-border-subtle px-3 py-2.5">
              <Search className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
              <label htmlFor="global-search-input" className="sr-only">
                Search all notes
              </label>
              <input
                id="global-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') onClose()
                }}
                placeholder="Search titles, tags, and note bodies…"
                className="w-full bg-transparent text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
                autoComplete="off"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="inline-flex h-6 w-6 items-center justify-center rounded text-text-muted hover:bg-surface-hover hover:text-text-primary"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {!query.trim() ? (
                <div className="space-y-2 px-2 py-4 text-center text-xs text-text-secondary">
                  <p>Search safely across all notes — special characters like quotes or AND/OR are sanitized automatically.</p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose()
                      onOpenFindInNote()
                    }}
                    className="rounded border border-border-strong bg-canvas px-3 py-1.5 text-xs font-medium text-text-primary hover:border-accent"
                  >
                    Open Find-in-Note (Ctrl+F)
                  </button>
                </div>
              ) : searching ? (
                <p className="py-6 text-center text-xs text-text-muted" role="status" aria-live="polite">
                  Searching…
                </p>
              ) : hits.length === 0 ? (
                <div className="py-8 text-center text-xs text-text-muted">
                  <p className="font-medium text-text-secondary">
                    No passages found for “{query}”
                  </p>
                  <p className="mt-1 text-[11px]">Try a shorter keyword or different phrase.</p>
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="mt-3 rounded border border-border-subtle px-3 py-1 text-[11px] font-medium text-text-primary hover:border-accent hover:text-accent"
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                <ul role="list" className="space-y-1">
                  {hits.map((hit) => (
                    <li key={hit.noteId}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectNote(hit.noteId, query)
                          onClose()
                        }}
                        className="w-full rounded-md px-3 py-2 text-left transition-colors hover:bg-surface-hover"
                      >
                        <div className="flex items-center gap-2">
                          <FileText className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                          <span className="truncate text-xs font-semibold text-text-primary">
                            {hit.title}
                          </span>
                          {hit.subject && (
                            <span className="ml-auto shrink-0 text-[10px] text-text-muted">
                              {hit.subject}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 line-clamp-2 pl-5 text-xs text-text-secondary">
                          {hit.snippet}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
