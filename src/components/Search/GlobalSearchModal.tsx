import { useEffect, useState } from 'react'
import { FileText, Search } from 'lucide-react'
import { dbClient } from '~/core/storage/db-client'
import type { SearchHit } from '~/core/storage/types'
import { ResponsiveDialog } from '~/components/Drawer/ResponsiveDialog'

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
    <ResponsiveDialog
      open={open}
      title="Search notes"
      ariaLabel="Global note search"
      onClose={onClose}
      maxWidthClass="max-w-lg"
    >
      <div className="flex items-center gap-2 rounded-md border border-border-subtle bg-canvas px-3 py-2">
        <Search className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
        <label htmlFor="global-search-input" className="sr-only">
          Search all notes
        </label>
        <input
          id="global-search-input"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search titles, tags, and note text…"
          className="w-full bg-transparent text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
          autoComplete="off"
        />
      </div>

      <div className="mt-3 max-h-72 overflow-y-auto">
        {!query.trim() ? (
          <div className="space-y-2.5 px-2 py-4 text-center text-xs text-text-secondary">
            <p>Type any word or phrase to search across all your notes.</p>
            <button
              type="button"
              onClick={() => {
                onClose()
                onOpenFindInNote()
              }}
              className="rounded border border-border-strong bg-canvas px-3 py-1.5 text-xs font-medium text-text-primary hover:border-accent"
            >
              Find in current note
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
                    <span
                      title={hit.title}
                      className="truncate text-xs font-semibold text-text-primary"
                    >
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
    </ResponsiveDialog>
  )
}
