import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { ArrowUpRight, BookmarkPlus, Eye, HelpCircle, Search, Sparkles, X } from 'lucide-react'
import type { ResolvedContext } from '~/core/context-resolver/resolver'
import { analyzeDoubtInNote } from '~/core/doubt/doubt-engine'

interface DoubtPopoverProps {
  context: ResolvedContext
  rawMd: string
  noteTitle: string
  onSaveDoubt: (summary: string) => void
  onJumpToHeading: (headingId: string) => void
  onClose: () => void
}

export function DoubtPopover({
  context,
  rawMd,
  noteTitle,
  onSaveDoubt,
  onJumpToHeading,
  onClose,
}: DoubtPopoverProps) {
  const [question, setQuestion] = useState('')
  const [submittedQ, setSubmittedQ] = useState('')
  const [answerRevealed, setAnswerRevealed] = useState(false)
  const [whyOpen, setWhyOpen] = useState(false)
  const [saved, setSaved] = useState(false)

  const analysis = useMemo(
    () =>
      analyzeDoubtInNote(
        rawMd,
        context.selectedText,
        context.enclosingSentence,
        context.heading || noteTitle,
        submittedQ,
      ),
    [rawMd, context.selectedText, context.enclosingSentence, context.heading, noteTitle, submittedQ],
  )

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault()
    setSubmittedQ(question)
    setAnswerRevealed(true)
  }

  const handleSave = () => {
    const summary = analysis.directAnswer?.sentence ?? context.enclosingSentence
    onSaveDoubt(summary)
    setSaved(true)
  }

  return (
    <motion.div
      data-ospre-selection-bar="true"
      role="dialog"
      aria-label="Smart doubt lookup"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="fixed right-4 bottom-4 z-40 w-[370px] max-w-[calc(100vw-2rem)] rounded-lg border border-border-strong bg-surface p-4 shadow-2xl overscroll-contain"
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-accent">
            <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{context.shortTitle}</span>
          </div>
          {context.heading && (
            <span className="mt-0.5 block text-[10px] text-text-muted">
              From {context.heading}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close doubt panel"
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-text-muted hover:bg-surface-hover hover:text-text-primary"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-3 text-xs leading-relaxed">
        {analysis.frontmatterMatch && (
          <div className="rounded border border-accent/45 bg-[var(--accent-primary-muted)] p-3">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="font-semibold text-accent">
                Note Doubt · {analysis.frontmatterMatch.term}
              </span>
              <span className="rounded bg-canvas/70 px-1.5 py-0.5 text-[10px] text-text-secondary">
                From frontmatter
              </span>
            </div>
            <p className="text-text-primary">{analysis.frontmatterMatch.answer}</p>
          </div>
        )}

        {analysis.directAnswer ? (
          <div className="rounded border border-border-subtle bg-canvas/80 p-3">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="font-medium text-text-primary">
                Answer hidden in this note
                <span className="ml-1.5 rounded bg-surface-hover px-1.5 py-0.5 text-[10px] capitalize text-text-muted">
                  {analysis.directAnswer.kind.replace('-', ' ')}
                </span>
              </span>
              <button
                type="button"
                onClick={() => onJumpToHeading(analysis.directAnswer!.headingId)}
                className="inline-flex shrink-0 items-center gap-0.5 text-[11px] text-accent hover:underline"
              >
                Jump
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>

            {answerRevealed ? (
              <p className="text-text-secondary">“{analysis.directAnswer.sentence}”</p>
            ) : (
              <button
                type="button"
                onClick={() => setAnswerRevealed(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded border border-dashed border-border-strong bg-surface/60 py-2.5 text-xs font-medium text-text-primary hover:border-accent"
              >
                <Eye className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                Reveal Answer from “{analysis.directAnswer.heading}”
              </button>
            )}
          </div>
        ) : (
          <div className="rounded border border-border-subtle bg-canvas/70 p-2.5">
            <span className="block font-medium text-text-primary">In This Context</span>
            <p className="mt-0.5 text-text-secondary">“{context.enclosingSentence}”</p>
          </div>
        )}

        {answerRevealed && analysis.relatedAnswers.length > 0 && (
          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-text-muted">
              More in this note
            </span>
            {analysis.relatedAnswers.slice(0, 2).map((rel, i) => (
              <div
                key={i}
                className="rounded border border-border-subtle bg-canvas/50 px-2.5 py-1.5 text-[11px] text-text-secondary"
              >
                <span className="line-clamp-2">{rel.sentence}</span>
                <button
                  type="button"
                  onClick={() => onJumpToHeading(rel.headingId)}
                  className="mt-1 text-[10px] text-accent hover:underline"
                >
                  Open {rel.heading}
                </button>
              </div>
            ))}
          </div>
        )}

        {analysis.relatedBoldTerms.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] text-text-muted">Linked concepts:</span>
            {analysis.relatedBoldTerms.map((term) => (
              <span
                key={term}
                className="rounded border border-border-subtle bg-canvas px-1.5 py-0.5 text-[10px] text-text-secondary"
              >
                {term}
              </span>
            ))}
          </div>
        )}

        <form onSubmit={handleAsk} className="flex items-center gap-1.5">
          <label htmlFor="doubt-question-input" className="sr-only">
            Ask a question inside this note
          </label>
          <input
            id="doubt-question-input"
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask why or how in this note…"
            className="min-w-0 flex-1 rounded border border-border-subtle bg-canvas px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-muted focus:border-accent"
          />
          <button
            type="submit"
            aria-label="Search note for answer"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-border-strong bg-surface-hover text-text-primary hover:border-accent hover:text-accent"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </form>

        {whyOpen && (
          <div className="rounded border border-accent/40 bg-[var(--accent-primary-muted)] p-2.5">
            <span className="flex items-center gap-1 font-medium text-accent">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Tailored Check
            </span>
            <p className="mt-0.5 text-text-primary">{analysis.elaborativePrompt}</p>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => setWhyOpen((prev) => !prev)}
            className="rounded border border-border-subtle px-2.5 py-1 text-xs font-medium text-text-secondary hover:border-accent hover:text-text-primary"
          >
            {whyOpen ? 'Hide Prompt' : 'Ask Why?'}
          </button>

          <button
            type="button"
            disabled={saved}
            onClick={handleSave}
            className="inline-flex items-center gap-1 rounded bg-accent px-2.5 py-1 text-xs font-semibold text-[#0b1116] hover:bg-[var(--accent-primary-hover)] disabled:opacity-65"
          >
            <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
            {saved ? 'Saved' : 'Save Doubt'}
          </button>
        </div>
      </div>
    </motion.div>
  )
}
