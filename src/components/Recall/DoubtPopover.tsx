import { useEffect, useMemo } from 'react'
import { motion } from 'motion/react'
import { ArrowUpRight, BookOpen, X } from 'lucide-react'
import { useIsMobile } from '~/hooks/useIsMobile'
import { BottomSheet } from '~/components/Drawer/BottomSheet'
import type { ResolvedContext } from '~/core/context-resolver/resolver'
import {
  analyzeDoubtInNote,
  type DoubtAnswerMatch,
} from '~/core/doubt/doubt-engine'

interface DoubtPopoverProps {
  context: ResolvedContext
  rawMd: string
  noteTitle: string
  onJumpToHeading: (headingId: string) => void
  onClose: () => void
}

export function DoubtPopover({
  context,
  rawMd,
  noteTitle,
  onJumpToHeading,
  onClose,
}: DoubtPopoverProps) {
  const isMobile = useIsMobile()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const analysis = useMemo(
    () =>
      analyzeDoubtInNote(
        rawMd,
        context.selectedText,
        context.enclosingSentence,
        context.heading || noteTitle,
      ),
    [rawMd, context.selectedText, context.enclosingSentence, context.heading, noteTitle],
  )

  const extraAnswers = useMemo<DoubtAnswerMatch[]>(() => {
    const list: DoubtAnswerMatch[] = []
    if (analysis.frontmatterMatch && analysis.directAnswer) list.push(analysis.directAnswer)
    list.push(...analysis.relatedAnswers)
    const seen = new Set<string>()
    return list
      .filter((a) => {
        const key = a.sentence.slice(0, 60).toLowerCase()
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      .slice(0, 2)
  }, [analysis])

  const handleJump = (headingId: string) => {
    onJumpToHeading(headingId)
    onClose()
  }

  const bodyContent = (
    <>
      {!isMobile && (
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-accent">
              <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Definition</span>
            </div>
            <div title={context.shortTitle} className="mt-0.5 truncate text-sm font-semibold text-text-primary">
              {context.shortTitle}
            </div>
            {context.heading && (
              <span className="mt-0.5 block text-[11px] text-text-muted">
                From “{context.heading}”
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close definition"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-text-muted hover:bg-surface-hover hover:text-text-primary"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {isMobile && context.heading && (
        <span className="mb-2.5 block text-[11px] text-text-muted">
          From “{context.heading}”
        </span>
      )}

      {analysis.frontmatterMatch ? (
        <div className="rounded-md border border-accent/45 bg-(--accent-primary-muted) p-3">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-accent">Definition</span>
            <span className="rounded bg-canvas/70 px-1.5 py-0.5 text-[10px] text-text-secondary">
              From this note
            </span>
          </div>
          <p className="text-xs leading-relaxed text-text-primary">
            {analysis.frontmatterMatch.answer}
          </p>
        </div>
      ) : analysis.directAnswer ? (
        <div className="rounded-md border border-border-subtle bg-canvas/80 p-3">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-text-secondary">
              Best answer in this note
            </span>
            <button
              type="button"
              onClick={() => handleJump(analysis.directAnswer!.headingId)}
              className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-medium text-accent hover:underline"
            >
              Jump
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
          <p className="text-xs leading-relaxed text-text-primary">
            {analysis.directAnswer.sentence}
          </p>
        </div>
      ) : (
        <div className="rounded-md border border-dashed border-border-strong bg-canvas/60 p-3">
          <p className="text-xs font-medium text-text-primary">No clear answer found in this note.</p>
          <p className="mt-1 text-[11px] leading-relaxed text-text-secondary">
            Try selecting a different term, or open the section where “{context.shortTitle}” is
            explained.
          </p>
        </div>
      )}

      {extraAnswers.length > 0 && (
        <div className="mt-3 space-y-1.5">
          <span className="block text-[11px] font-medium text-text-muted">Also in this note</span>
          {extraAnswers.map((match, i) => (
            <div
              key={`${match.headingId}-${i}`}
              className="rounded border border-border-subtle bg-canvas/50 px-2.5 py-2 text-[11px] leading-relaxed text-text-secondary"
            >
              <p>{match.sentence}</p>
              <button
                type="button"
                onClick={() => handleJump(match.headingId)}
                className="mt-1 inline-flex items-center gap-0.5 font-medium text-accent hover:underline"
              >
                Open {match.heading}
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
        <span title={context.selectedText} className="min-w-0 truncate text-[11px] text-text-muted">“{context.selectedText}”</span>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex shrink-0 items-center rounded border border-border-subtle px-2.5 py-1 text-xs font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary"
        >
          Close
        </button>
      </div>
    </>
  )

  if (isMobile) {
    return (
      <BottomSheet
        open
        title={context.shortTitle}
        ariaLabel="Definition"
        onClose={onClose}
      >
        {bodyContent}
      </BottomSheet>
    )
  }

  return (
    <motion.div
      data-ospre-selection-bar="true"
      role="dialog"
      aria-label="Definition"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="fixed right-4 bottom-4 z-40 max-h-[70vh] w-[360px] overflow-y-auto rounded-lg border border-border-strong bg-surface p-4 shadow-2xl overscroll-contain"
    >
      {bodyContent}
    </motion.div>
  )
}
