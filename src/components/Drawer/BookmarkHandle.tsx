import { useRef, useState } from 'react'
import { Bookmark } from 'lucide-react'
import { getBookmarkColor, MAX_BOOKMARKS_PER_NOTE } from '~/core/spacing/bookmarks'
import type { BookmarkRecord } from '~/core/storage/types'

interface BookmarkHandleProps {
  bookmarks: BookmarkRecord[]
  onDropAtRatio: (ratio: number) => void
  onJumpToBookmark: (bm: BookmarkRecord) => void
}

/**
 * Draggable margin bookmark rail & handle.
 * Includes full keyboard support (ArrowUp/ArrowDown + Enter) as an alternative to dragging.
 */
export function BookmarkHandle({
  bookmarks,
  onDropAtRatio,
  onJumpToBookmark,
}: BookmarkHandleProps) {
  const railRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)
  const [handleRatio, setHandleRatio] = useState(0.18)

  const atCap = bookmarks.length >= MAX_BOOKMARKS_PER_NOTE

  const ratioFromClientY = (clientY: number) => {
    const rect = railRef.current?.getBoundingClientRect()
    if (!rect || rect.height === 0) return 0
    return Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragging(true)
    setHandleRatio(ratioFromClientY(e.clientY))
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging) return
    setHandleRatio(ratioFromClientY(e.clientY))
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging) return
    setDragging(false)
    const nextRatio = ratioFromClientY(e.clientY)
    setHandleRatio(nextRatio)
    if (!atCap) onDropAtRatio(nextRatio)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHandleRatio((r) => Math.min(1, Number((r + 0.05).toFixed(2))))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHandleRatio((r) => Math.max(0, Number((r - 0.05).toFixed(2))))
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (!atCap) onDropAtRatio(handleRatio)
    }
  }

  return (
    <div
      ref={railRef}
      aria-label="Bookmark margin rail"
      className="fixed top-20 bottom-10 left-2 z-20 hidden w-7 flex-col items-center md:flex"
    >
      <div className="absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-border-subtle" aria-hidden="true" />

      {bookmarks.map((bm) => {
        const color = getBookmarkColor(bm.colorSlot)
        return (
          <button
            key={bm.id}
            type="button"
            onClick={() => onJumpToBookmark(bm)}
            title={`${bm.customTitle ?? bm.title} (${color.name})`}
            aria-label={`Jump to bookmark ${bm.colorSlot}: ${bm.customTitle ?? bm.title}`}
            style={{
              top: `${bm.approxRatio * 100}%`,
              backgroundColor: color.hex,
            }}
            className="absolute left-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full text-[9px] font-bold tabular-nums text-[#111317] ring-2 ring-canvas transition-transform hover:scale-125"
          >
            {bm.colorSlot}
          </button>
        )
      })}

      <button
        type="button"
        disabled={atCap}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onKeyDown={handleKeyDown}
        title={
          atCap
            ? 'Maximum of 7 bookmarks reached'
            : 'Drag to place a bookmark, or press ArrowUp/Down and Enter'
        }
        aria-label="Draggable bookmark handle. Press Enter to drop a bookmark here."
        style={{ top: `${handleRatio * 100}%` }}
        className={`absolute left-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-surface text-accent shadow-sm ${
          dragging ? 'cursor-grabbing border-accent scale-110 select-none' : 'cursor-grab border-border-strong hover:border-accent'
        } disabled:cursor-not-allowed disabled:opacity-40`}
      >
        <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  )
}
