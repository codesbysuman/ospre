import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Brain, CheckCircle2, Eye, Lightbulb, RotateCcw, X } from 'lucide-react'
import type { ResolvedContext } from '~/core/context-resolver/resolver'
import { scoreRecallAttempt, type ConfidenceLevel, type ScoreResult } from '~/core/scorer/scorer'
import { scheduleNextReview } from '~/core/spacing/fsrs-store'
import { UnifiedCapture, type CaptureMode } from './UnifiedCapture'

interface InlineRecallCardProps {
  context: ResolvedContext
  onLogged: (entry: {
    exactText: string
    heading: string
    inputMode: CaptureMode
    confidence: ConfidenceLevel
    score: number
    isHighConfidenceError: boolean
    nextReviewAt: string
    saveMiss: boolean
    feedback: string
  }) => void
  onRetry?: () => void
  onClose: () => void
}

function buildHint(text: string, level: number): string {
  const words = text.split(/\s+/).filter(Boolean)
  if (level === 1) {
    return `${words.length} word${words.length > 1 ? 's' : ''}`
  }
  if (level === 2) {
    return `Starts with: ${words.map((w) => `${w[0]}…`).join(' ')}`
  }
  return words
    .map((w) => (w.length <= 2 ? w : `${w.slice(0, 2)}${'_'.repeat(Math.min(4, w.length - 2))}`))
    .join(' ')
}

export function InlineRecallCard({ context, onLogged, onRetry, onClose }: InlineRecallCardProps) {
  const [captureText, setCaptureText] = useState('')
  const [captureMode, setCaptureMode] = useState<CaptureMode>('write')
  const [confidence, setConfidence] = useState<ConfidenceLevel>('shaky')
  const [hintLevel, setHintLevel] = useState(0)
  const [result, setResult] = useState<ScoreResult | null>(null)
  const [nextReviewDate, setNextReviewDate] = useState<string | null>(null)

  const handleReveal = () => {
    const scored = scoreRecallAttempt(captureText, context.selectedText, confidence)
    const scheduled = scheduleNextReview(scored.score, confidence)
    setResult(scored)
    setNextReviewDate(scheduled.nextReviewAt)
    onLogged({
      exactText: context.selectedText,
      heading: context.heading,
      inputMode: captureMode,
      confidence,
      score: scored.score,
      isHighConfidenceError: scored.isHighConfidenceError,
      nextReviewAt: scheduled.nextReviewAt,
      saveMiss: scored.verdict !== 'sure' || scheduled.flagWeakSpot,
      feedback: scored.feedback,
    })
  }

  const handleRetry = () => {
    setCaptureText('')
    setHintLevel(0)
    setResult(null)
    setNextReviewDate(null)
    onRetry?.()
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !result) {
        e.preventDefault()
        handleReveal()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return (
    <motion.div
      role="dialog"
      aria-label="Active recall check"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="fixed inset-x-3 bottom-3 z-40 max-h-[75vh] overflow-y-auto rounded-lg border border-border-strong bg-surface p-4 shadow-2xl overscroll-contain sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[360px]"
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-accent">
            <Brain className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Active Recall</span>
          </div>
          {context.heading && (
            <p title={context.heading} className="mt-0.5 truncate text-[11px] text-text-muted">
              From “{context.heading}”
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close recall card"
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-text-muted hover:bg-surface-hover hover:text-text-primary"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {!result ? (
        <div className="space-y-3">
          <p className="rounded-md border border-border-subtle bg-canvas/70 px-3 py-2 text-xs leading-relaxed text-text-secondary">
            The selected text is blurred in your note. Write or speak what you remember below.
          </p>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setHintLevel((l) => Math.min(3, l + 1))}
              disabled={hintLevel >= 3}
              className="inline-flex items-center gap-1 rounded border border-border-subtle px-2.5 py-1 text-[11px] font-medium text-text-secondary hover:border-border-strong hover:text-text-primary disabled:opacity-45"
            >
              <Lightbulb className="h-3 w-3 text-(--hl-recall-shaky)" aria-hidden="true" />
              {hintLevel === 0 ? 'Show hint' : `Hint ${hintLevel}/3`}
            </button>
            {hintLevel > 0 && (
              <p className="rounded border border-border-subtle/70 bg-canvas/50 px-2.5 py-1.5 font-mono text-[11px] text-text-secondary">
                {buildHint(context.selectedText, hintLevel)}
              </p>
            )}
          </div>

          <UnifiedCapture
            value={captureText}
            mode={captureMode}
            onChange={(text, src) => {
              setCaptureText(text)
              setCaptureMode(src)
            }}
            onModeChange={setCaptureMode}
          />

          <div>
            <span className="mb-1.5 block text-[11px] font-medium text-text-secondary">
              How sure do you feel?
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(['guessing', 'shaky', 'sure'] as const).map((level) => {
                const active = confidence === level
                return (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setConfidence(level)}
                    className={`rounded border px-2 py-1.5 text-xs font-medium capitalize transition-colors ${
                      active
                        ? level === 'sure'
                          ? 'border-(--hl-recall-sure) bg-(--hl-recall-sure)/20 text-text-primary'
                          : level === 'shaky'
                            ? 'border-(--hl-recall-shaky) bg-(--hl-recall-shaky)/20 text-text-primary'
                            : 'border-(--hl-recall-miss) bg-(--hl-recall-miss)/20 text-text-primary'
                        : 'border-border-subtle bg-canvas text-text-muted hover:text-text-secondary'
                    }`}
                  >
                    {level}
                  </button>
                )
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleReveal}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-accent px-3 py-2 text-xs font-semibold text-[#0b1116] hover:bg-(--accent-primary-hover)"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Reveal & Check
          </button>
        </div>
      ) : (
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between rounded-md border border-border-subtle bg-canvas px-3 py-2">
            <span className="flex items-center gap-1.5 font-semibold text-text-primary">
              <CheckCircle2
                className="h-4 w-4"
                style={{
                  color:
                    result.verdict === 'sure'
                      ? 'var(--hl-recall-sure)'
                      : result.verdict === 'partial'
                        ? 'var(--hl-recall-shaky)'
                        : 'var(--hl-recall-miss)',
                }}
                aria-hidden="true"
              />
              Score: <span className="tabular-nums">{result.score}%</span>
            </span>
            <span className="capitalize text-text-muted">Felt: {confidence}</span>
          </div>

          <div className="rounded-md border border-border-subtle bg-canvas/70 px-3 py-2">
            <span className="block text-[10px] font-medium uppercase tracking-wide text-text-muted">
              Expected
            </span>
            <p className="mt-1 leading-relaxed text-text-primary">{context.selectedText}</p>
          </div>

          <p className="leading-relaxed text-text-secondary">{result.feedback}</p>

          {(result.matched.length > 0 || result.missing.length > 0) && (
            <div className="flex flex-wrap gap-1.5">
              {result.matched.map((term) => (
                <span
                  key={`m-${term}`}
                  className="rounded border border-(--hl-recall-sure)/40 bg-(--hl-recall-sure)/12 px-2 py-0.5 text-[11px] text-(--hl-recall-sure)"
                >
                  {term}
                </span>
              ))}
              {result.missing.map((term) => (
                <span
                  key={`x-${term}`}
                  className="rounded border border-(--hl-recall-miss)/40 bg-(--hl-recall-miss)/12 px-2 py-0.5 text-[11px] text-(--hl-recall-miss)"
                >
                  {term}
                </span>
              ))}
            </div>
          )}

          {nextReviewDate && (
            <p className="text-[11px] text-text-muted">
              Suggested next review:{' '}
              {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
                new Date(nextReviewDate),
              )}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-border-strong bg-canvas py-2 text-xs font-medium text-text-primary hover:border-accent"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md bg-accent py-2 text-xs font-semibold text-[#0b1116] hover:bg-(--accent-primary-hover)"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </motion.div>
  )
}
