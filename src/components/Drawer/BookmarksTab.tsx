import { useMemo, useState } from 'react'
import { AlertCircle, Bookmark, HelpCircle, Highlighter, Trash2 } from 'lucide-react'
import type { HighlightRecord, StudyItemRecord } from '~/core/storage/types'

type SavedFilter = 'all' | 'highlights' | 'doubts' | 'misses'

interface UnifiedEntry {
  key: string
  kind: Exclude<SavedFilter, 'all'>
  id: string
  title: string
  subtitle: string
  color: string
  createdAt: string
  raw: HighlightRecord | StudyItemRecord
}

interface BookmarksTabProps {
  highlights: HighlightRecord[]
  studyItems: StudyItemRecord[]
  isDraggingText?: boolean
  onDropTextHighlight: (text: string) => void
  onJumpToHighlight?: (hl: HighlightRecord) => void
  onDeleteHighlight: (id: string) => void
  onJumpToStudyItem: (item: StudyItemRecord) => void
  onDeleteStudyItem: (id: string) => void
}

const FILTERS: Array<{ id: SavedFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'highlights', label: 'Highlights' },
  { id: 'doubts', label: 'Doubts' },
  { id: 'misses', label: 'Misses' },
]

export function BookmarksTab({
  highlights,
  studyItems,
  isDraggingText = false,
  onDropTextHighlight,
  onJumpToHighlight,
  onDeleteHighlight,
  onJumpToStudyItem,
  onDeleteStudyItem,
}: BookmarksTabProps) {
  const [filter, setFilter] = useState<SavedFilter>('all')
  const [dragOver, setDragOver] = useState(false)

  const entries = useMemo<UnifiedEntry[]>(() => {
    const out: UnifiedEntry[] = []

    for (const hl of highlights) {
      out.push({
        key: `hl-${hl.id}`,
        kind: 'highlights',
        id: hl.id,
        title: hl.exactText,
        subtitle: hl.heading,
        color: hl.color,
        createdAt: hl.createdAt,
        raw: hl,
      })
    }

    for (const item of studyItems) {
      const isDoubt = item.type === 'doubt'
      out.push({
        key: `si-${item.id}`,
        kind: isDoubt ? 'doubts' : 'misses',
        id: item.id,
        title: item.customTitle ?? item.title,
        subtitle: item.noteContent,
        color: isDoubt ? 'var(--accent-primary)' : 'var(--hl-recall-miss)',
        createdAt: item.createdAt,
        raw: item,
      })
    }

    return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [highlights, studyItems])

  const counts = useMemo(() => {
    const c: Record<SavedFilter, number> = {
      all: entries.length,
      highlights: 0,
      doubts: 0,
      misses: 0,
    }
    for (const e of entries) c[e.kind] += 1
    return c
  }, [entries])

  const visible = useMemo(
    () => (filter === 'all' ? entries : entries.filter((e) => e.kind === filter)),
    [entries, filter],
  )

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragOver(false)
    const dropped = e.dataTransfer.getData('text/plain').trim()
    if (dropped) onDropTextHighlight(dropped)
  }

  const handleJump = (entry: UnifiedEntry) => {
    if (entry.kind === 'highlights') onJumpToHighlight?.(entry.raw as HighlightRecord)
    else onJumpToStudyItem(entry.raw as StudyItemRecord)
  }

  const handleDelete = (entry: UnifiedEntry) => {
    if (entry.kind === 'highlights') onDeleteHighlight(entry.id)
    else onDeleteStudyItem(entry.id)
  }

  const renderIcon = (entry: UnifiedEntry) => {
    if (entry.kind === 'highlights') {
      return (
        <Highlighter
          className="mt-0.5 h-3.5 w-3.5 shrink-0"
          style={{ color: entry.color }}
          aria-hidden="true"
        />
      )
    }
    if (entry.kind === 'doubts') {
      return <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
    }
    return (
      <AlertCircle
        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-(--hl-recall-miss)"
        aria-hidden="true"
      />
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-text-secondary tabular-nums">
          Saved ({counts.all})
        </span>
      </div>

      {/* Drop target appears below header only while dragging text */}
      {(isDraggingText || dragOver) && (
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`rounded-md border border-dashed px-3 py-2.5 text-center text-[11px] transition-colors ${
            dragOver
              ? 'border-accent bg-(--accent-primary-muted) text-accent'
              : 'border-accent/70 bg-canvas text-text-primary'
          }`}
        >
          {dragOver ? 'Release to highlight' : 'Drop here to highlight'}
        </div>
      )}

      {/* Filter pills */}
      <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filter saved items">
        {FILTERS.map(({ id, label }) => {
          const count = counts[id]
          if (id !== 'all' && count === 0) return null
          const active = filter === id
          return (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setFilter(id)}
              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium tabular-nums transition-colors ${
                active
                  ? 'border-accent/50 bg-(--accent-primary-muted) text-accent'
                  : 'border-border-subtle bg-canvas text-text-muted hover:text-text-secondary'
              }`}
            >
              {label} {count}
            </button>
          )
        })}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-md border border-dashed border-border-subtle px-3 py-6 text-center text-xs text-text-muted">
          <Bookmark className="mx-auto mb-2 h-4 w-4 text-accent/70" aria-hidden="true" />
          <p className="font-medium text-text-secondary">Nothing saved yet</p>
          <p className="mt-1 text-[11px] leading-relaxed">
            Select any text in your note to highlight it or practice with Recall.
          </p>
        </div>
      ) : (
        <ul role="list" className="space-y-1.5">
          {visible.map((entry) => (
            <li
              key={entry.key}
              className="group rounded-md border border-border-subtle bg-canvas/60 p-2.5 transition-colors hover:border-border-strong"
            >
              <div className="flex items-start gap-2">
                {renderIcon(entry)}

                <button
                  type="button"
                  onClick={() => handleJump(entry)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="line-clamp-2 text-xs font-medium text-text-primary group-hover:text-accent">
                    {entry.title}
                  </div>
                  {entry.subtitle && entry.subtitle !== entry.title && (
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-text-secondary">
                      {entry.subtitle}
                    </p>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(entry)}
                  aria-label={`Delete ${entry.title}`}
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-text-muted opacity-75 hover:bg-surface-hover hover:text-(--hl-recall-miss) group-hover:opacity-100"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
