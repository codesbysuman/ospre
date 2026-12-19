import { useState } from 'react'
import { motion } from 'motion/react'
import { Brain, CheckCircle2, Eye, Lightbulb, X } from 'lucide-react'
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
  return words.map((w) => (w.length <= 2 ? w : `${w.slice(0, 2)}${'_'.repeat(Math.min(4, w.length - 2))}`)).join(' ')
}

export function InlineRecallCard({ context, onLogged, onClose }: InlineRecallCardProps) {
  const [captureText, setCaptureText] = useState('')
  const [captureMode, setCaptureMode] = useState<CaptureMode>('write')
  const [confidence, setConfidence] = useState<ConfidenceLevel>('shaky')
  const [hintLevel, setHintLevel] = useState(0)
  const [result, setResult] = useState<ScoreResult | null>(null)
  const [nextReviewDate, setNextReviewDate] = useState<string | null>(null)

  const maskedSentence = context.enclosingSentence.replace(
    context.selectedText,
    '••••••••',
  )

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

  return (
    <motion.div
      role="dialog"
      aria-label="Active recall check"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="fixed right-4 bottom-4 z-40 w-[360px] max-w-[calc(100vw-2rem)] rounded-lg border border-border-strong bg-surface p-4 shadow-2xl overscroll-contain"
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-accent">
          <Brain className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Active Recall</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close recall card"
          className="inline-flex h-6 w-6 items-center justify-center rounded text-text-muted hover:bg-surface-hover hover:text-text-primary"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="mb-3 rounded border border-border-subtle bg-canvas/80 p-2.5 text-xs leading-relaxed text-text-secondary">
        {result ? (
          <p className="text-text-primary">
            Expected: <strong className="text-accent">{context.selectedText}</strong>
          </p>
        ) : (
          <p>
            {maskedSentence.includes('••••••••') ? maskedSentence : (
              <>
                Recall the masked phrase:{' '}
                <span className="ospre-recall-mask">{context.selectedText}</span>
              </>
            )}
          </p>
        )}
      </div>

      {!result ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setHintLevel((l) => Math.min(3, l + 1))}
              disabled={hintLevel >= 3}
              className="inline-flex items-center gap-1 rounded border border-border-subtle px-2 py-1 text-[11px] font-medium text-text-secondary hover:border-border-strong hover:text-text-primary disabled:opacity-45"
            >
              <Lightbulb className="h-3 w-3 text-[var(--hl-recall-shaky)]" aria-hidden="true" />
              {hintLevel === 0 ? 'Show Hint' : `Hint ${hintLevel}/3`}
            </button>
            {hintLevel > 0 && (
              <span className="truncate text-[11px] text-text-secondary">
                {buildHint(context.selectedText, hintLevel)}
              </span>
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
              Confidence before reveal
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
                    className={`rounded border px-2 py-1 text-xs font-medium capitalize transition-colors ${
                      active
                        ? level === 'sure'
                          ? 'border-[var(--hl-recall-sure)] bg-[var(--hl-recall-sure)]/20 text-text-primary'
                          : level === 'shaky'
                            ? 'border-[var(--hl-recall-shaky)] bg-[var(--hl-recall-shaky)]/20 text-text-primary'
                            : 'border-[var(--hl-recall-miss)] bg-[var(--hl-recall-miss)]/20 text-text-primary'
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
            className="inline-flex w-full items-center justify-center gap-1.5 rounded bg-accent px-3 py-1.5 text-xs font-semibold text-[#0b1116] hover:bg-[var(--accent-primary-hover)]"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Reveal & Grade
          </button>
        </div>
      ) : (
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between rounded border border-border-subtle bg-canvas px-3 py-2">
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
            <span className="capitalize text-text-muted">Confidence: {confidence}</span>
          </div>

          <p className="leading-relaxed text-text-secondary">{result.feedback}</p>

          {result.missing.length > 0 && (
            <div className="text-[11px] text-[var(--hl-recall-miss)]">
              Missing: {result.missing.join(', ')}
            </div>
          )}

          {nextReviewDate && (
            <div className="text-[11px] text-text-muted">
              Next scheduled review:{' '}
              {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
                new Date(nextReviewDate),
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded border border-border-strong bg-surface-hover py-1.5 text-xs font-medium text-text-primary hover:border-accent"
          >
            Done
          </button>
        </div>
      )}
    </motion.div>
  )
}
