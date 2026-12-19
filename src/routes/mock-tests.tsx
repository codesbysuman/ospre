import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowUpRight, CheckCircle2 } from 'lucide-react'
import { dbClient } from '~/core/storage/db-client'
import type { NoteRecord, RecallLogRecord } from '~/core/storage/types'
import { parseFrontmatter } from '~/core/markdown/frontmatter'
import { scoreRecallAttempt, type ConfidenceLevel, type ScoreResult } from '~/core/scorer/scorer'
import { scheduleNextReview } from '~/core/spacing/fsrs-store'
import { UnifiedCapture, type CaptureMode } from '~/components/Recall/UnifiedCapture'
import { MobileDock } from '~/components/AppShell/MobileDock'

export const Route = createFileRoute('/mock-tests')({
  component: MockTestsPage,
})

interface TestPrompt {
  id: string
  noteId: string
  noteTitle: string
  heading: string
  promptText: string
  expectedAnswer: string
  isWeakSpot: boolean
}

function buildPromptsFromData(notes: NoteRecord[], logs: RecallLogRecord[]): TestPrompt[] {
  const prompts: TestPrompt[] = []
  const seenAnswers = new Set<string>()

  // 1. Prioritize Weak Spots (high-confidence errors and low scores)
  for (const log of logs) {
    if (log.score >= 70 && !log.isHighConfidenceError) continue
    const key = `${log.noteId}:${log.exactText.toLowerCase()}`
    if (seenAnswers.has(key)) continue
    seenAnswers.add(key)
    const note = notes.find((n) => n.id === log.noteId)
    if (!note) continue

    prompts.push({
      id: `weak-${log.id}`,
      noteId: log.noteId,
      noteTitle: note.title,
      heading: log.heading,
      promptText: `Explain or recall the key term “${log.exactText.slice(0, 2)}…” from ${log.heading || note.title}.`,
      expectedAnswer: log.exactText,
      isWeakSpot: true,
    })
  }

  // 2. Pull bold concepts from notes as active-recall questions
  for (const note of notes) {
    const { body } = parseFrontmatter(note.rawMd)
    const matches = Array.from(body.matchAll(/\*\*([^*]{3,48})\*\*/g))
    let currentHeading = note.title
    const lines = body.split(/\r?\n/)
    const headingMap = new Map<string, string>()

    for (const line of lines) {
      const hm = line.match(/^#{1,3}\s+(.+)$/)
      if (hm) currentHeading = hm[1].trim()
      for (const bm of line.matchAll(/\*\*([^*]{3,48})\*\*/g)) {
        headingMap.set(bm[1], currentHeading)
      }
    }

    for (const m of matches.slice(0, 3)) {
      const term = m[1].trim()
      const key = `${note.id}:${term.toLowerCase()}`
      if (seenAnswers.has(key)) continue
      seenAnswers.add(key)
      const heading = headingMap.get(term) ?? note.title
      prompts.push({
        id: `concept-${note.id}-${key.length}-${prompts.length}`,
        noteId: note.id,
        noteTitle: note.title,
        heading,
        promptText: `From “${heading}”: recall the highlighted concept starting with “${term.slice(0, 2)}…”.`,
        expectedAnswer: term,
        isWeakSpot: false,
      })
    }
  }

  return prompts
}

function MockTestsPage() {
  const [prompts, setPrompts] = useState<TestPrompt[]>([])
  const [idx, setIdx] = useState(0)
  const [answer, setAnswer] = useState('')
  const [captureMode, setCaptureMode] = useState<CaptureMode>('write')
  const [confidence, setConfidence] = useState<ConfidenceLevel>('shaky')
  const [result, setResult] = useState<ScoreResult | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([dbClient.listNotes(), dbClient.listRecallLogs()]).then(([notes, logs]) => {
      setPrompts(buildPromptsFromData(notes, logs))
      setLoading(false)
    })
  }, [])

  const current = prompts[idx] ?? null

  const handleGrade = async () => {
    if (!current) return
    const scored = scoreRecallAttempt(answer, current.expectedAnswer, confidence)
    const scheduled = scheduleNextReview(scored.score, confidence)
    setResult(scored)
    await dbClient.addRecallLog({
      noteId: current.noteId,
      exactText: current.expectedAnswer,
      heading: current.heading,
      inputMode: captureMode,
      confidence,
      score: scored.score,
      isHighConfidenceError: scored.isHighConfidenceError,
      nextReviewAt: scheduled.nextReviewAt,
    })
  }

  const handleNext = () => {
    setResult(null)
    setAnswer('')
    setConfidence('shaky')
    setIdx((prev) => (prompts.length > 0 ? (prev + 1) % prompts.length : 0))
  }

  return (
    <div className="min-h-screen bg-canvas pb-20 text-text-primary md:pb-0">
      <header className="sticky top-0 z-20 flex h-12 items-center justify-between border-b border-border-subtle bg-canvas/95 px-4 backdrop-blur-sm">
        <Link
          to="/home"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Library</span>
        </Link>
        <nav aria-label="Primary navigation" className="hidden items-center gap-5 text-xs font-medium text-text-secondary md:flex">
          <Link to="/home" className="hover:text-text-primary">Home</Link>
          <Link to="/mock-tests" className="text-text-primary">Tests</Link>
          <Link to="/settings" className="hover:text-text-primary">Profile</Link>
        </nav>
        <span className="text-xs tabular-nums text-text-muted">
          {prompts.length > 0 ? `${idx + 1} / ${prompts.length}` : '0 / 0'}
        </span>
      </header>

      <main id="main-content" className="mx-auto max-w-2xl px-5 py-10">
        {loading ? (
          <div className="h-56 animate-pulse rounded-lg bg-surface" role="status" aria-busy="true" />
        ) : !current ? (
          <div className="rounded-lg border border-dashed border-border-strong bg-surface/50 p-8 text-center">
            <p className="text-sm font-medium text-text-primary">No test prompts yet</p>
            <p className="mt-1 text-xs text-text-secondary">
              Import notes with bold key terms or log a Recall attempt in the reader.
            </p>
            <Link
              to="/note/$noteId"
              params={{ noteId: 'bio-cell-04' }}
              className="mt-4 inline-flex items-center gap-1 rounded bg-accent px-3 py-1.5 text-xs font-semibold text-[#0b1116]"
            >
              Open Reader
            </Link>
          </div>
        ) : (
          <div className="space-y-5 rounded-lg border border-border-subtle bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-text-secondary">
                {current.isWeakSpot && (
                  <span className="rounded bg-[var(--hl-recall-miss)]/20 px-2 py-0.5 text-[11px] font-medium text-[var(--hl-recall-miss)]">
                    Weak Spot
                  </span>
                )}
                <span>{current.noteTitle}</span>
              </div>
              <Link
                to="/note/$noteId"
                params={{ noteId: current.noteId }}
                className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
              >
                Open in Note
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <h1 className="text-lg font-semibold leading-snug text-text-primary">
              {current.promptText}
            </h1>

            {!result ? (
              <div className="space-y-4">
                <UnifiedCapture
                  value={answer}
                  mode={captureMode}
                  onChange={(text, src) => {
                    setAnswer(text)
                    setCaptureMode(src)
                  }}
                  onModeChange={setCaptureMode}
                />

                <div className="grid grid-cols-3 gap-2">
                  {(['guessing', 'shaky', 'sure'] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={confidence === level}
                      onClick={() => setConfidence(level)}
                      className={`rounded border px-2 py-1.5 text-xs font-medium capitalize ${
                        confidence === level
                          ? 'border-accent bg-[var(--accent-primary-muted)] text-accent'
                          : 'border-border-subtle bg-canvas text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleGrade}
                  className="w-full rounded bg-accent py-2 text-xs font-semibold text-[#0b1116] hover:bg-[var(--accent-primary-hover)]"
                >
                  Check Answer
                </button>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between rounded border border-border-subtle bg-canvas px-4 py-3">
                  <span className="flex items-center gap-2 text-sm font-semibold text-text-primary">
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
                    <span className="tabular-nums">{result.score}%</span>
                  </span>
                  <span className="text-text-secondary">
                    Expected: <strong className="text-text-primary">{current.expectedAnswer}</strong>
                  </span>
                </div>

                <p className="leading-relaxed text-text-secondary">{result.feedback}</p>

                <button
                  type="button"
                  onClick={handleNext}
                  className="w-full rounded border border-border-strong bg-surface-hover py-2 text-xs font-semibold text-text-primary hover:border-accent"
                >
                  Next Prompt
                </button>
              </div>
            )}
          </div>
        )}
      </main>
      <MobileDock />
    </div>
  )
}
