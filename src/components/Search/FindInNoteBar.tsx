import { ChevronDown, ChevronUp, Search, X } from 'lucide-react'

interface FindInNoteBarProps {
  open: boolean
  query: string
  matchCount: number
  activeIndex: number
  onQueryChange: (q: string) => void
  onPrev: () => void
  onNext: () => void
  onClose: () => void
}

export function FindInNoteBar({
  open,
  query,
  matchCount,
  activeIndex,
  onQueryChange,
  onPrev,
  onNext,
  onClose,
}: FindInNoteBarProps) {
  if (!open) return null

  return (
    <div
      role="search"
      aria-label="Find in current note"
      className="fixed top-14 right-4 z-30 flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 shadow-lg"
    >
      <Search className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
      <label htmlFor="find-in-note-input" className="sr-only">
        Find in note
      </label>
      <input
        id="find-in-note-input"
        type="search"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            if (e.shiftKey) onPrev()
            else onNext()
          }
          if (e.key === 'Escape') onClose()
        }}
        placeholder="Find in note…"
        className="w-40 bg-transparent text-xs text-text-primary placeholder:text-text-muted focus:outline-none sm:w-48"
        autoComplete="off"
      />
      <span className="min-w-[3.2rem] text-right text-[11px] tabular-nums text-text-muted">
        {query ? (matchCount === 0 ? '0/0' : `${activeIndex + 1}/${matchCount}`) : ''}
      </span>
      <button
        type="button"
        onClick={onPrev}
        disabled={matchCount === 0}
        aria-label="Previous match"
        className="inline-flex h-6 w-6 items-center justify-center rounded text-text-secondary hover:bg-surface-hover hover:text-text-primary disabled:opacity-40"
      >
        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onNext}
        disabled={matchCount === 0}
        aria-label="Next match"
        className="inline-flex h-6 w-6 items-center justify-center rounded text-text-secondary hover:bg-surface-hover hover:text-text-primary disabled:opacity-40"
      >
        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close find in note"
        className="inline-flex h-6 w-6 items-center justify-center rounded text-text-secondary hover:bg-surface-hover hover:text-text-primary"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  )
}
