import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Trash2, X } from 'lucide-react'
import {
  findNextAvailableSlot,
  getBookmarkColor,
  type BookmarkSlot,
} from '~/core/spacing/bookmarks'
import type { BookmarkRecord } from '~/core/storage/types'
import { BottomSheet } from './BottomSheet'

interface BookmarkRibbonRailProps {
  articleRef: React.RefObject<HTMLElement | null>
  bookmarks: BookmarkRecord[]
  renderKey: string
  onPlaceBookmark: (payload: {
    anchorTextEstimate: string
    heading: string
    approxRatio: number
  }) => void
  onMoveBookmark: (
    bookmarkId: string,
    payload: { anchorTextEstimate: string; heading: string; approxRatio: number },
  ) => void
  onDeleteBookmark: (bookmarkId: string) => void
  onJumpToBookmark: (bm: BookmarkRecord, targetEl?: HTMLElement | null) => void
}

const DRAG_THRESHOLD_PX = 10
const MOBILE_DROP_PREVIEW_MS = 700

interface DroppedPreview {
  key: number
  colorSlot: BookmarkSlot
  top: number
  text: string
}

function findBlockByAnchor(
  article: HTMLElement,
  anchorText: string,
  fallbackRatio: number,
): HTMLElement | null {
  const blocks = Array.from(
    article.querySelectorAll('p, h1, h2, h3, h4, li, blockquote, tr'),
  ) as HTMLElement[]
  if (blocks.length === 0) return null

  const clean = anchorText.trim().toLowerCase()
  if (clean.length >= 6) {
    const exact = blocks.find((b) =>
      (b.textContent ?? '').replace(/\s+/g, ' ').toLowerCase().includes(clean.slice(0, 36)),
    )
    if (exact) return exact
  }

  const idx = Math.max(
    0,
    Math.min(blocks.length - 1, Math.round(fallbackRatio * (blocks.length - 1))),
  )
  return blocks[idx] ?? null
}

function findNearestBlockAtY(
  article: HTMLElement,
  clientY: number,
): { el: HTMLElement; text: string; heading: string; ratio: number } | null {
  const blocks = Array.from(
    article.querySelectorAll('p, h1, h2, h3, h4, li, blockquote'),
  ) as HTMLElement[]
  if (blocks.length === 0) return null

  let bestEl = blocks[0]
  let bestDist = Infinity
  for (const el of blocks) {
    const rect = el.getBoundingClientRect()
    const center = rect.top + rect.height / 2
    const dist = Math.abs(center - clientY)
    if (dist < bestDist) {
      bestDist = dist
      bestEl = el
    }
  }

  const articleRect = article.getBoundingClientRect()
  const elRect = bestEl.getBoundingClientRect()
  const relTop = elRect.top - articleRect.top
  const ratio = Math.max(0, Math.min(1, relTop / Math.max(1, articleRect.height)))

  let heading = ''
  for (const b of blocks) {
    if (b === bestEl) break
    if (/^H[1-3]$/.test(b.tagName)) heading = b.textContent?.trim() ?? ''
  }
  if (/^H[1-3]$/.test(bestEl.tagName)) heading = bestEl.textContent?.trim() ?? ''

  const text = (bestEl.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 90)
  return { el: bestEl, text, heading, ratio }
}

function RibbonTab({
  color,
  slot,
  active = false,
  title,
}: {
  color: string
  slot?: number
  active?: boolean
  title?: string
}) {
  return (
    <span
      title={title}
      className={`relative inline-flex h-7 w-5 items-start justify-center pt-1 transition-transform ${
        active ? 'scale-110 drop-shadow-lg' : 'hover:scale-110'
      }`}
    >
      <svg
        viewBox="0 0 20 28"
        fill="none"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <path
          d="M2 2C2 0.89543 2.89543 0 4 0H16C17.1046 0 18 0.89543 18 2V26.2C18 27.0324 17.0439 27.5015 16.3846 26.9936L10.6154 22.5492C10.2535 22.2704 9.74651 22.2704 9.38462 22.5492L3.61538 26.9936C2.95608 27.5015 2 27.0324 2 26.2V2Z"
          fill={color}
        />
      </svg>
      {slot !== undefined && (
        <span className="relative z-10 text-[9px] font-bold tabular-nums text-[#111317]">
          {slot}
        </span>
      )}
    </span>
  )
}

/**
 * Tactile vertical bookmark rail running alongside the note prose.
 * Clicking the resting origin ribbon opens a compact list popover (desktop)
 * or BottomSheet (mobile) showing all placed bookmarks.
 */
export function BookmarkRibbonRail({
  articleRef,
  bookmarks,
  renderKey,
  onPlaceBookmark,
  onMoveBookmark,
  onDeleteBookmark,
  onJumpToBookmark,
}: BookmarkRibbonRailProps) {
  const railRef = useRef<HTMLDivElement>(null)
  const dragStartYRef = useRef<number>(0)
  const didDragRef = useRef<boolean>(false)

  const [positions, setPositions] = useState<Record<string, number>>({})
  const [draggingId, setDraggingId] = useState<string | 'new' | null>(null)
  const [dragTop, setDragTop] = useState<number>(0)
  const [previewLine, setPreviewLine] = useState<string>('')
  const [listOpen, setListOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [droppedPreview, setDroppedPreview] = useState<DroppedPreview | null>(null)
  const dropPreviewTimerRef = useRef<number | null>(null)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const sync = () => setIsMobile(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(
    () => () => {
      if (dropPreviewTimerRef.current !== null) {
        window.clearTimeout(dropPreviewTimerRef.current)
      }
    },
    [],
  )

  const clearDroppedPreview = useCallback(() => {
    if (dropPreviewTimerRef.current !== null) {
      window.clearTimeout(dropPreviewTimerRef.current)
      dropPreviewTimerRef.current = null
    }
    setDroppedPreview(null)
  }, [])

  const showDroppedPreview = useCallback(
    (colorSlot: BookmarkSlot, top: number, text: string) => {
      if (!isMobile) return
      if (dropPreviewTimerRef.current !== null) {
        window.clearTimeout(dropPreviewTimerRef.current)
      }
      setDroppedPreview({ key: Date.now(), colorSlot, top, text })
      dropPreviewTimerRef.current = window.setTimeout(() => {
        setDroppedPreview(null)
        dropPreviewTimerRef.current = null
      }, MOBILE_DROP_PREVIEW_MS)
    },
    [isMobile],
  )

  useEffect(() => {
    if (!draggingId) return
    const preventScroll = (e: TouchEvent) => {
      e.preventDefault()
    }
    window.addEventListener('touchmove', preventScroll, { passive: false })
    return () => {
      window.removeEventListener('touchmove', preventScroll)
    }
  }, [draggingId])

  useEffect(() => {
    if (!listOpen || isMobile) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setListOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [listOpen, isMobile])

  const nextSlot: BookmarkSlot =
    findNextAvailableSlot(bookmarks.map((b) => b.colorSlot)) ??
    (((bookmarks.length % 7) + 1) as BookmarkSlot)
  const nextColor = getBookmarkColor(nextSlot).hex

  const recalcPositions = useCallback(() => {
    const article = articleRef.current
    if (!article) return
    const articleRect = article.getBoundingClientRect()
    const next: Record<string, number> = {}
    for (const bm of bookmarks) {
      const el = findBlockByAnchor(article, bm.anchorTextEstimate, bm.approxRatio)
      if (el) {
        const elRect = el.getBoundingClientRect()
        next[bm.id] = Math.max(0, elRect.top - articleRect.top + 4)
      } else {
        next[bm.id] = bm.approxRatio * articleRect.height
      }
    }
    setPositions(next)
  }, [articleRef, bookmarks])

  useEffect(() => {
    recalcPositions()
    const article = articleRef.current
    if (!article) return

    const ro = new ResizeObserver(() => recalcPositions())
    ro.observe(article)
    window.addEventListener('resize', recalcPositions)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', recalcPositions)
    }
  }, [recalcPositions, renderKey, articleRef])

  const startDrag = (id: string | 'new', e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    dragStartYRef.current = e.clientY
    didDragRef.current = false
    clearDroppedPreview()
    setDraggingId(id)

    const railRect = railRef.current?.getBoundingClientRect()
    if (railRect) {
      setDragTop(Math.max(0, Math.min(railRect.height - 20, e.clientY - railRect.top)))
    }
  }

  const moveDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingId) return
    if (Math.abs(e.clientY - dragStartYRef.current) > DRAG_THRESHOLD_PX) {
      didDragRef.current = true
    }

    const railRect = railRef.current?.getBoundingClientRect()
    const article = articleRef.current
    if (!railRect || !article) return

    const clamped = Math.max(0, Math.min(railRect.height - 20, e.clientY - railRect.top))
    setDragTop(clamped)

    const hit = findNearestBlockAtY(article, e.clientY)
    setPreviewLine(hit?.text ?? '')
  }

  const cancelDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingId) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    didDragRef.current = false
    setDraggingId(null)
    setPreviewLine('')
  }

  const endDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingId) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }

    const active = draggingId
    const wasMoved = didDragRef.current
    setDraggingId(null)
    setPreviewLine('')

    if (!wasMoved) return

    const article = articleRef.current
    if (!article) return
    const hit = findNearestBlockAtY(article, e.clientY)
    if (!hit) return

    const railRect = railRef.current?.getBoundingClientRect()
    const hitRect = hit.el.getBoundingClientRect()
    const previewTop = railRect
      ? Math.max(0, Math.min(railRect.height - 20, hitRect.top - railRect.top + 4))
      : dragTop
    const activeBookmark = active === 'new' ? null : bookmarks.find((bm) => bm.id === active)
    showDroppedPreview(activeBookmark?.colorSlot ?? nextSlot, previewTop, hit.text)

    if (active === 'new') {
      onPlaceBookmark({
        anchorTextEstimate: hit.text,
        heading: hit.heading,
        approxRatio: hit.ratio,
      })
    } else {
      onMoveBookmark(active, {
        anchorTextEstimate: hit.text,
        heading: hit.heading,
        approxRatio: hit.ratio,
      })
    }
  }

  const renderBookmarksList = () =>
    bookmarks.length === 0 ? (
      <div className="px-2 py-4 text-center text-xs text-text-muted">
        <p className="font-medium text-text-secondary">No bookmarks yet</p>
        <p className="mt-1 text-[11px] leading-relaxed">
          Drag the ribbon onto any line to mark your spot.
        </p>
      </div>
    ) : (
      <ul role="list" className="space-y-1.5">
        {bookmarks.map((bm) => {
          const color = getBookmarkColor(bm.colorSlot).hex
          return (
            <li
              key={bm.id}
              className="group flex items-start gap-2 rounded-md border border-border-subtle bg-canvas/60 p-2 transition-colors hover:border-border-strong"
            >
              <span
                className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold tabular-nums text-[#111317]"
                style={{ backgroundColor: color }}
              >
                {bm.colorSlot}
              </span>
              <button
                type="button"
                onClick={() => {
                  const el = articleRef.current
                    ? findBlockByAnchor(articleRef.current, bm.anchorTextEstimate, bm.approxRatio)
                    : null
                  onJumpToBookmark(bm, el)
                  setListOpen(false)
                }}
                className="min-w-0 flex-1 text-left"
              >
                <div className="line-clamp-1 text-xs font-medium text-text-primary group-hover:text-accent">
                  {bm.title}
                </div>
                <p className="mt-0.5 line-clamp-1 text-[11px] text-text-secondary">
                  {bm.anchorTextEstimate}
                </p>
              </button>
              <button
                type="button"
                onClick={() => onDeleteBookmark(bm.id)}
                aria-label={`Remove bookmark ${bm.colorSlot}`}
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-text-muted hover:bg-surface-hover hover:text-(--hl-recall-miss)"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
              </button>
            </li>
          )
        })}
      </ul>
    )

  return (
    <div
      ref={railRef}
      aria-label="Note bookmark rail"
      className="relative w-0 shrink-0 select-none sm:w-7"
    >
      {/* Subtle vertical guide line running along the note (hidden on mobile) */}
      <div
        className="absolute top-0 bottom-0 left-1/2 hidden w-px -translate-x-1/2 bg-border-subtle sm:block"
        aria-hidden="true"
      />

      {/* Preview line tooltip while dragging */}
      {draggingId && previewLine && (
        <div
          style={{ top: Math.max(0, dragTop - 10) }}
          className="pointer-events-none absolute left-8 z-30 w-48 truncate rounded border border-accent/40 bg-elevated px-2 py-1 text-[10px] text-text-primary shadow-xl sm:w-56"
        >
          {previewLine}
        </div>
      )}

      {/* Visual ghost ribbon while dragging a new bookmark */}
      {draggingId === 'new' && (
        <div
          style={{ top: `${dragTop}px` }}
          className="pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 -translate-y-1/2"
          aria-hidden="true"
        >
          <RibbonTab color={nextColor} active />
        </div>
      )}

      {/* Temporary mobile confirmation at the drop location */}
      <AnimatePresence>
        {isMobile && droppedPreview && (
          <motion.div
            key={droppedPreview.key}
            initial={{ opacity: 0, scale: 0.9, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            style={{ top: `${droppedPreview.top}px` }}
            className="pointer-events-none absolute left-0 z-40 flex -translate-y-1/2 items-center gap-1.5 rounded-full border border-border-strong bg-elevated px-1.5 py-1 shadow-xl"
            aria-live="polite"
          >
            <RibbonTab
              color={getBookmarkColor(droppedPreview.colorSlot).hex}
              slot={droppedPreview.colorSlot}
              active
            />
            <span className="whitespace-nowrap pr-1 text-[10px] font-medium text-text-primary">
              Dropped here
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Placed bookmarks bound to live text block positions */}
      {bookmarks.map((bm) => {
        const isDragging = draggingId === bm.id
        const color = getBookmarkColor(bm.colorSlot).hex
        const topPx = isDragging ? dragTop : (positions[bm.id] ?? 0)

        return (
          <div
            key={bm.id}
            style={{ top: `${topPx}px` }}
            className="group absolute left-1/2 z-20 hidden -translate-x-1/2 sm:block"
          >
            <button
              type="button"
              onPointerDown={(e) => startDrag(bm.id, e)}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={cancelDrag}
              onClick={() => {
                if (didDragRef.current) {
                  didDragRef.current = false
                  return
                }
                const el = articleRef.current
                  ? findBlockByAnchor(articleRef.current, bm.anchorTextEstimate, bm.approxRatio)
                  : null
                onJumpToBookmark(bm, el)
              }}
              aria-label={`Bookmark ${bm.colorSlot}: ${bm.anchorTextEstimate}`}
              className={`block touch-none focus-visible:outline-accent ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <RibbonTab
                color={color}
                slot={bm.colorSlot}
                active={isDragging}
                title={`${bm.heading || 'Bookmark'}\n“${bm.anchorTextEstimate}”\n(Drag to move · Click to jump)`}
              />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onDeleteBookmark(bm.id)
              }}
              aria-label={`Remove bookmark ${bm.colorSlot}`}
              className="absolute -top-2 -right-2 hidden h-4 w-4 items-center justify-center rounded-full border border-border-strong bg-surface text-text-muted hover:text-(--hl-recall-miss) group-hover:flex"
            >
              <X className="h-2.5 w-2.5" aria-hidden="true" />
            </button>
          </div>
        )
      })}

      {/* Fresh ribbon floats on mobile (zero layout width) and stays sticky on the rail on sm+ */}
      <div className="pointer-events-none flex h-full flex-col justify-end">
        <div className="fixed bottom-20 left-3 z-20 flex justify-center pb-1 sm:sticky sm:bottom-8 sm:left-auto">
          <div className="relative">
            <button
              type="button"
              onPointerDown={(e) => startDrag('new', e)}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={cancelDrag}
              onClick={() => {
                if (didDragRef.current) {
                  didDragRef.current = false
                  return
                }
                setListOpen((o) => !o)
              }}
              aria-haspopup="dialog"
              aria-expanded={listOpen}
              title={'Click to view bookmarks \u00b7 Drag onto any line to place'}
              aria-label="Open bookmarks or drag new bookmark ribbon onto a line"
              className={`pointer-events-auto -m-2 flex touch-none select-none items-center gap-1.5 rounded-full border border-border-subtle bg-surface/90 py-1 pr-2.5 pl-1.5 shadow-lg transition-opacity sm:m-0 sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none ${
                draggingId === 'new'
                  ? 'cursor-grabbing opacity-35'
                  : 'cursor-grab opacity-90 hover:opacity-100'
              }`}
            >
              <RibbonTab color={nextColor} />
              <span className="text-[10px] font-medium text-text-secondary sm:hidden">Drag</span>
            </button>

            {/* Desktop compact popover anchored beside origin ribbon */}
            {!isMobile && (
              <AnimatePresence>
                {listOpen && (
                  <>
                    <div
                      className="pointer-events-auto fixed inset-0 z-40"
                      onClick={() => setListOpen(false)}
                      aria-hidden="true"
                    />
                    <motion.div
                      role="dialog"
                      aria-label="Bookmarks list"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.14, ease: 'easeOut' }}
                      className="pointer-events-auto absolute bottom-0 left-8 z-50 w-64 rounded-lg border border-border-strong bg-surface p-2.5 shadow-2xl"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-semibold text-text-primary tabular-nums">
                          Bookmarks ({bookmarks.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => setListOpen(false)}
                          aria-label="Close bookmarks list"
                          className="inline-flex h-5 w-5 items-center justify-center rounded text-text-muted hover:bg-surface-hover hover:text-text-primary"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="max-h-60 overflow-y-auto">{renderBookmarksList()}</div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>

      {/* Mobile bottom sheet reusing BottomSheet */}
      {isMobile && (
        <BottomSheet
          open={listOpen}
          title={`Bookmarks (${bookmarks.length})`}
          ariaLabel="Bookmarks list"
          onClose={() => setListOpen(false)}
        >
          {renderBookmarksList()}
        </BottomSheet>
      )}
    </div>
  )
}
