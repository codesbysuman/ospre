import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, ChevronLeft, ChevronRight, FileText, X } from 'lucide-react'
import type { NoteRecord } from '~/core/storage/types'
import { BottomSheet } from '~/components/Drawer/BottomSheet'

interface NoteSwitcherProps {
  notes: NoteRecord[]
  activeNoteId: string
  onSelectNote: (noteId: string) => void
}

const PAGE_SIZE = 4

export function NoteSwitcher({ notes, activeNoteId, onSelectNote }: NoteSwitcherProps) {
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(0)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const sync = () => setIsMobile(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  const activeNote = notes.find((n) => n.id === activeNoteId)
  const totalPages = Math.max(1, Math.ceil(notes.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages - 1)
  const visibleNotes = notes.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE)

  const cardsContent = (
    <>
      <div className="space-y-1.5">
        {visibleNotes.map((note) => {
          const isActive = note.id === activeNoteId
          return (
            <button
              key={note.id}
              type="button"
              onClick={() => {
                onSelectNote(note.id)
                setOpen(false)
              }}
              className={`w-full rounded-md border p-2.5 text-left transition-colors ${
                isActive
                  ? 'border-accent/50 bg-[var(--accent-primary-muted)]'
                  : 'border-border-subtle bg-canvas/60 hover:border-border-strong hover:bg-surface-hover'
              }`}
            >
              <div className="flex items-start gap-2">
                <FileText
                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                    isActive ? 'text-accent' : 'text-text-muted'
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-text-primary">
                    {note.title}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-text-muted">
                    <span>{note.subject}</span>
                    {note.tags.slice(0, 2).map((tag) => (
                      <span key={tag} className="rounded bg-surface px-1 py-0.5">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {totalPages > 1 && (
        <div className="mt-3 flex items-center justify-between border-t border-border-subtle pt-2.5 text-[11px] tabular-nums text-text-muted">
          <button
            type="button"
            disabled={safePage === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="inline-flex items-center gap-0.5 rounded px-2 py-1 hover:bg-surface-hover hover:text-text-primary disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Prev
          </button>
          <span>
            Page {safePage + 1} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages - 1}
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            className="inline-flex items-center gap-0.5 rounded px-2 py-1 hover:bg-surface-hover hover:text-text-primary disabled:opacity-40"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  )

  return (
    <div className="relative min-w-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="flex max-w-[180px] items-center gap-1 rounded px-1.5 py-1 text-left text-xs font-medium text-text-primary transition-colors hover:bg-surface-hover sm:max-w-[260px] sm:gap-1.5 sm:px-2"
      >
        <span className="truncate">{activeNote?.title ?? 'Select note…'}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-text-muted transition-transform ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {!isMobile ? (
        <AnimatePresence>
          {open && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setOpen(false)}
                aria-hidden="true"
              />
              <motion.div
                role="dialog"
                aria-label="Switch active note"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="absolute top-full left-0 z-50 mt-2 w-80 rounded-lg border border-border-strong bg-surface p-3 shadow-2xl"
              >
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-text-primary">Switch Note</span>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close note switcher"
                    className="inline-flex h-6 w-6 items-center justify-center rounded text-text-muted hover:bg-surface-hover hover:text-text-primary"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                {cardsContent}
              </motion.div>
            </>
          )}
        </AnimatePresence>
      ) : (
        <BottomSheet
          open={open}
          title="Switch Note"
          ariaLabel="Switch active note"
          onClose={() => setOpen(false)}
        >
          {cardsContent}
        </BottomSheet>
      )}
    </div>
  )
}
