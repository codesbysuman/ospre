import { createFileRoute, Link } from '@tanstack/react-router'
import { lazy, Suspense, useEffect, useState } from 'react'
import { MotionConfig } from 'motion/react'
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FilePlus2,
  Layers,
  Play,
  X,
} from 'lucide-react'
import { dbClient } from '~/core/storage/db-client'
import type { NoteRecord, RecallLogRecord } from '~/core/storage/types'
import { extractStudyBlocksFromMarkdown, type StudyBlock } from '~/core/markdown/study-blocks'
import { deriveNoteTitle } from '~/core/markdown/frontmatter'
import { scoreRecallAttempt, type ConfidenceLevel, type ScoreResult } from '~/core/scorer/scorer'
import { scheduleNextReview } from '~/core/spacing/fsrs-store'
import { MobileDock } from '~/components/AppShell/MobileDock'
import { useOverlayMode } from '~/components/AppShell/useOverlayMode'
import { BottomSheet } from '~/components/Drawer/BottomSheet'
import type { CaptureMode } from '~/components/Recall/UnifiedCapture'
import { PRIVATE_ROBOTS, canonicalLink, pageMeta } from '~/core/seo/site'

const UnifiedCapture = lazy(() =>
  import('~/components/Recall/UnifiedCapture').then((m) => ({ default: m.UnifiedCapture })),
)

export const Route = createFileRoute('/mock-tests')({
  head: () => ({
    meta: pageMeta({
      title: 'Mock Tests — Ospre',
      description:
        'Practice with multiple-choice questions, short answers, and flashcards generated from your notes and weak spots.',
      path: '/mock-tests',
      robots: PRIVATE_ROBOTS,
    }),
    links: [canonicalLink('/mock-tests')],
  }),
  component: MockTestsPage,
})

interface TestCardDeck {
  id: string
  title: string
  subtitle: string
  noteId?: string
  items: TestQuestion[]
}

interface TestQuestion {
  id: string
  noteId?: string
  noteTitle: string
  block: StudyBlock
  isWeakSpot: boolean
}

const CUSTOM_TESTS_KEY = 'ospre-custom-tests-v1'

interface StoredCustomTest {
  id: string
  title: string
  rawMd: string
  createdAt: string
}

function loadCustomTests(): StoredCustomTest[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(CUSTOM_TESTS_KEY)
    return raw ? (JSON.parse(raw) as StoredCustomTest[]) : []
  } catch {
    return []
  }
}

function saveCustomTests(tests: StoredCustomTest[]): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(CUSTOM_TESTS_KEY, JSON.stringify(tests))
}

function buildDecks(
  notes: NoteRecord[],
  logs: RecallLogRecord[],
  customTests: StoredCustomTest[],
): TestCardDeck[] {
  const decks: TestCardDeck[] = []

  // 1. Custom imported Markdown tests
  for (const ct of customTests) {
    const blocks = extractStudyBlocksFromMarkdown(ct.rawMd)
    if (blocks.length === 0) continue
    decks.push({
      id: ct.id,
      title: ct.title,
      subtitle: `${blocks.length} question${blocks.length === 1 ? '' : 's'} · Custom test`,
      items: blocks.map((block, i) => ({
        id: `${ct.id}-${i}`,
        noteTitle: ct.title,
        block,
        isWeakSpot: false,
      })),
    })
  }

  // 2. Weak Spots deck from recall logs
  const weakItems: TestQuestion[] = []
  const seen = new Set<string>()
  for (const log of logs) {
    if (log.score >= 70 && !log.isHighConfidenceError) continue
    const key = `${log.noteId}:${log.exactText.toLowerCase()}`
    if (seen.has(key)) continue
    seen.add(key)
    const note = notes.find((n) => n.id === log.noteId)
    if (!note) continue
    weakItems.push({
      id: `weak-${log.id}`,
      noteId: log.noteId,
      noteTitle: note.title,
      isWeakSpot: true,
      block: {
        kind: 'qna',
        question: `Recall “${log.exactText.slice(0, 2)}…” from ${log.heading || note.title}`,
        answer: log.exactText,
      },
    })
  }
  if (weakItems.length > 0) {
    decks.push({
      id: 'weak-spots',
      title: 'Weak Spots Review',
      subtitle: `${weakItems.length} item${weakItems.length === 1 ? '' : 's'} · Prioritized by FSRS`,
      items: weakItems,
    })
  }

  // 3. Embedded study blocks inside notes
  for (const note of notes) {
    const blocks = extractStudyBlocksFromMarkdown(note.rawMd)
    if (blocks.length === 0) continue
    decks.push({
      id: `note-deck-${note.id}`,
      title: note.title,
      subtitle: `${blocks.length} embedded question${blocks.length === 1 ? '' : 's'}`,
      noteId: note.id,
      items: blocks.map((block, i) => ({
        id: `${note.id}-${i}`,
        noteId: note.id,
        noteTitle: note.title,
        block,
        isWeakSpot: false,
      })),
    })
  }

  return decks
}

function MockTestsPage() {
  const [decks, setDecks] = useState<TestCardDeck[]>([])
  const [activeDeck, setActiveDeck] = useState<TestCardDeck | null>(null)
  const [idx, setIdx] = useState(0)
  const [answer, setAnswer] = useState('')
  const [captureMode, setCaptureMode] = useState<CaptureMode>('write')
  const [confidence, setConfidence] = useState<ConfidenceLevel>('shaky')
  const [mcqChoice, setMcqChoice] = useState<string | null>(null)
  const [fcFlipped, setFcFlipped] = useState(false)
  const [result, setResult] = useState<ScoreResult | null>(null)
  const [loading, setLoading] = useState(true)

  // Create test modal state
  const overlayMode = useOverlayMode()
  const [createOpen, setCreateOpen] = useState(false)
  const [testMd, setTestMd] = useState('')
  const [createError, setCreateError] = useState<string | null>(null)
  const [copiedPrompt, setCopiedPrompt] = useState(false)

  useEffect(() => {
    if (!createOpen || overlayMode !== 'dialog') return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCreateOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [createOpen, overlayMode])

  const refreshDecks = async () => {
    const [notes, logs] = await Promise.all([dbClient.listNotes(), dbClient.listRecallLogs()])
    setDecks(buildDecks(notes, logs, loadCustomTests()))
    setLoading(false)
  }

  useEffect(() => {
    void refreshDecks()
  }, [])

  const current = activeDeck?.items[idx] ?? null
  const mcqBlock = current?.block.kind === 'mcq' ? current.block : null

  const handleGradeQna = async (expectedAnswer: string) => {
    const scored = scoreRecallAttempt(answer, expectedAnswer, confidence)
    const scheduled = scheduleNextReview(scored.score, confidence)
    setResult(scored)
    if (current?.noteId) {
      await dbClient.addRecallLog({
        noteId: current.noteId,
        exactText: expectedAnswer,
        heading: current.noteTitle,
        inputMode: captureMode,
        confidence,
        score: scored.score,
        isHighConfidenceError: scored.isHighConfidenceError,
        nextReviewAt: scheduled.nextReviewAt,
      })
    }
  }

  const handleNext = () => {
    setResult(null)
    setAnswer('')
    setMcqChoice(null)
    setFcFlipped(false)
    setConfidence('shaky')
    if (!activeDeck) return
    setIdx((prev) => (prev + 1) % activeDeck.items.length)
  }

  const handleCreateTest = (e: React.FormEvent) => {
    e.preventDefault()
    const blocks = extractStudyBlocksFromMarkdown(testMd)
    if (blocks.length === 0) {
      setCreateError('No valid ```mcq, ```qna, or ```flashcard blocks found. Copy the prompt for formatting.')
      return
    }
    const existing = loadCustomTests()
    const next: StoredCustomTest = {
      id: `test-${Date.now().toString(36)}`,
      title: deriveNoteTitle(testMd, `Test ${existing.length + 1}`),
      rawMd: testMd,
      createdAt: new Date().toISOString(),
    }
    saveCustomTests([next, ...existing])
    setTestMd('')
    setCreateError(null)
    setCreateOpen(false)
    void refreshDecks()
  }

  const createForm = (
    <form onSubmit={handleCreateTest} className="space-y-3">
      <div className="flex items-center justify-between gap-2 rounded border border-dashed border-border-strong bg-canvas/60 px-3 py-2">
        <span className="text-xs text-text-secondary">Generate with AI</span>
        <button
          type="button"
          onClick={async () => {
            const { TEST_AI_PROMPT } = await import('~/core/prompts/ai-prompts')
            await navigator.clipboard.writeText(TEST_AI_PROMPT)
            setCopiedPrompt(true)
            window.setTimeout(() => setCopiedPrompt(false), 2000)
          }}
          className="inline-flex items-center gap-1.5 rounded border border-border-subtle bg-surface px-2.5 py-1 text-xs font-medium text-text-primary hover:border-accent"
        >
          {copiedPrompt ? (
            <Check className="h-3.5 w-3.5 text-(--hl-recall-sure)" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          )}
          {copiedPrompt ? 'Copied' : 'Copy Test Prompt'}
        </button>
      </div>

      <div>
        <label htmlFor="create-test-md" className="mb-1.5 block text-xs font-medium text-text-secondary">
          Paste Markdown test (supports mcq, qna, flashcard)
        </label>
        <textarea
          id="create-test-md"
          rows={9}
          value={testMd}
          onChange={(e) => setTestMd(e.target.value)}
          placeholder={'# Biology Quiz\n\n```mcq\nQ: ...\nA) ...\nB) ...\nAnswer: A\n```'}
          className="w-full rounded border border-border-subtle bg-canvas p-3 font-mono text-xs text-text-primary placeholder:text-text-muted focus:border-accent"
          spellCheck={false}
        />
      </div>

      {createError && (
        <p role="alert" className="text-xs text-(--hl-recall-miss)">
          {createError}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setCreateOpen(false)}
          className="rounded border border-border-subtle px-3 py-1.5 text-xs text-text-secondary hover:text-text-primary"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="rounded bg-accent px-3.5 py-1.5 text-xs font-semibold text-[#0b1116] hover:bg-(--accent-primary-hover)"
        >
          Save Test
        </button>
      </div>
    </form>
  )

  return (
    <MotionConfig reducedMotion="user">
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

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-7 items-center gap-1.5 rounded bg-accent px-2.5 text-xs font-semibold text-[#0b1116] hover:bg-(--accent-primary-hover)"
        >
          <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
          Create Test
        </button>
      </header>

      <main id="main-content" className="mx-auto max-w-4xl px-5 py-8">
        {loading ? (
          <div className="h-44 animate-pulse rounded-lg bg-surface" role="status" aria-busy="true" />
        ) : !activeDeck ? (
          decks.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border-strong bg-surface/40 p-10 text-center">
              <ClipboardCheck className="mx-auto mb-2 h-6 w-6 text-text-muted" aria-hidden="true" />
              <h1 className="text-base font-semibold text-text-primary">No tests yet</h1>
              <p className="mt-1 text-xs text-text-secondary">
                Create a Markdown test (MCQ, Q&amp;A, Flashcards) or log Recall checks inside a note.
              </p>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded bg-accent px-3.5 py-1.5 text-xs font-semibold text-[#0b1116]"
              >
                <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                Create Test
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <h1 className="text-xl font-semibold text-text-primary">Tests</h1>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {decks.map((deck) => (
                  <button
                    key={deck.id}
                    type="button"
                    onClick={() => {
                      setActiveDeck(deck)
                      setIdx(0)
                      setResult(null)
                      setMcqChoice(null)
                      setFcFlipped(false)
                    }}
                    className="group flex flex-col justify-between rounded-lg border border-border-subtle bg-surface p-4 text-left transition-colors hover:border-accent/60 hover:bg-surface-hover"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Layers className="h-4 w-4 text-accent" aria-hidden="true" />
                        <Play className="h-3.5 w-3.5 text-text-muted group-hover:text-accent" aria-hidden="true" />
                      </div>
                      <h2 className="mt-3 text-sm font-semibold text-text-primary">{deck.title}</h2>
                      <p className="mt-1 text-xs text-text-secondary">{deck.subtitle}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )
        ) : current ? (
          <div className="mx-auto max-w-2xl space-y-5 rounded-lg border border-border-subtle bg-surface p-6">
            <div className="flex items-center justify-between gap-2 text-xs text-text-secondary">
              <button
                type="button"
                onClick={() => setActiveDeck(null)}
                className="inline-flex items-center gap-1 hover:text-text-primary"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                All Tests
              </button>
              <span className="tabular-nums text-text-muted">
                {idx + 1} / {activeDeck.items.length}
              </span>
              {current.noteId && (
                <Link
                  to="/note/$noteId"
                  params={{ noteId: current.noteId }}
                  className="inline-flex items-center gap-1 text-accent hover:underline"
                >
                  Open Note
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>

            {mcqBlock && (
              <div className="space-y-4">
                <h1 className="text-base font-semibold text-text-primary">{mcqBlock.question}</h1>
                <div className="space-y-2">
                  {mcqBlock.options.map((opt) => {
                    const isAnswer = opt.key === mcqBlock.answer
                    const isChosen = opt.key === mcqChoice
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setMcqChoice(opt.key)}
                        className={`flex w-full items-center gap-2.5 rounded-md border px-3.5 py-2.5 text-left text-xs transition-colors ${
                          mcqChoice
                            ? isAnswer
                              ? 'border-(--hl-recall-sure) bg-(--hl-recall-sure)/15 text-text-primary'
                              : isChosen
                                ? 'border-(--hl-recall-miss) bg-(--hl-recall-miss)/15 text-text-primary'
                                : 'border-border-subtle bg-canvas/50 text-text-muted'
                            : 'border-border-subtle bg-canvas text-text-primary hover:border-accent'
                        }`}
                      >
                        <span className="font-mono font-semibold text-accent">{opt.key}</span>
                        <span>{opt.text}</span>
                      </button>
                    )
                  })}
                </div>
                {mcqChoice && (
                  <div className="space-y-3 border-t border-border-subtle pt-3 text-xs">
                    {mcqBlock.explanation && (
                      <p className="text-text-secondary">{mcqBlock.explanation}</p>
                    )}
                    <button
                      type="button"
                      onClick={handleNext}
                      className="w-full rounded bg-accent py-2 font-semibold text-[#0b1116]"
                    >
                      Next Question
                    </button>
                  </div>
                )}
              </div>
            )}

            {current.block.kind === 'flashcard' && (
              <div className="space-y-4">
                <h1 className="text-base font-semibold text-text-primary">{current.block.front}</h1>
                {fcFlipped ? (
                  <div className="space-y-4 rounded-md border border-border-subtle bg-canvas p-4 text-xs leading-relaxed text-text-secondary">
                    <p className="text-text-primary">{current.block.back}</p>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="w-full rounded bg-accent py-2 font-semibold text-[#0b1116]"
                    >
                      Next Card
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setFcFlipped(true)}
                    className="w-full rounded border border-border-strong bg-canvas py-2.5 text-xs font-medium text-accent hover:border-accent"
                  >
                    Flip Answer
                  </button>
                )}
              </div>
            )}

            {current.block.kind === 'qna' && (
              <div className="space-y-4">
                <h1 className="text-base font-semibold text-text-primary">{current.block.question}</h1>
                {!result ? (
                  <div className="space-y-3">
                    <Suspense fallback={null}>
                      <UnifiedCapture
                        value={answer}
                        mode={captureMode}
                        onChange={(text, src) => {
                          setAnswer(text)
                          setCaptureMode(src)
                        }}
                        onModeChange={setCaptureMode}
                      />
                    </Suspense>
                    <div className="grid grid-cols-3 gap-2">
                      {(['guessing', 'shaky', 'sure'] as const).map((level) => (
                        <button
                          key={level}
                          type="button"
                          aria-pressed={confidence === level}
                          onClick={() => setConfidence(level)}
                          className={`rounded border px-2 py-1.5 text-xs font-medium capitalize ${
                            confidence === level
                              ? 'border-accent bg-(--accent-primary-muted) text-accent'
                              : 'border-border-subtle bg-canvas text-text-secondary'
                          }`}
                        >
                          {level}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleGradeQna(current.block.kind === 'qna' ? current.block.answer : '')}
                      className="w-full rounded bg-accent py-2 text-xs font-semibold text-[#0b1116]"
                    >
                      Check Answer
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between rounded border border-border-subtle bg-canvas px-3 py-2">
                      <span className="flex items-center gap-1.5 font-semibold text-text-primary">
                        <CheckCircle2 className="h-4 w-4 text-accent" aria-hidden="true" />
                        <span className="tabular-nums">{result.score}%</span>
                      </span>
                      <span className="text-text-secondary">
                        Expected: <strong className="text-text-primary">{current.block.kind === 'qna' ? current.block.answer : ''}</strong>
                      </span>
                    </div>
                    <p className="text-text-secondary">{result.feedback}</p>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="w-full rounded border border-border-strong bg-surface-hover py-2 font-semibold text-text-primary"
                    >
                      Next Question
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : null}
      </main>

      {/* Portal BottomSheet on mobile; centered dialog only on tablet/desktop */}
      {overlayMode === 'sheet' ? (
        <BottomSheet
          open={createOpen}
          title="Create Markdown Test"
          ariaLabel="Create Markdown test"
          onClose={() => setCreateOpen(false)}
        >
          {createForm}
        </BottomSheet>
      ) : createOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          onClick={() => setCreateOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Create Markdown test"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-lg border border-border-strong bg-surface p-5 shadow-2xl overscroll-contain"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-text-primary">Create Markdown Test</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close create test dialog"
                className="inline-flex h-6 w-6 items-center justify-center rounded text-text-muted hover:text-text-primary"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {createForm}
          </div>
        </div>
      ) : null}

      <MobileDock />
      </div>
    </MotionConfig>
  )
}
