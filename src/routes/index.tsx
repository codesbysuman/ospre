import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { motion } from 'motion/react'
import { BookOpen, Bookmark, Brain, Eye, FileCode2, HelpCircle, Library } from 'lucide-react'

export const Route = createFileRoute('/')({
  component: LandingPage,
})

function LandingPage() {
  const [revealed, setRevealed] = useState(false)
  const [confidence, setConfidence] = useState<'guessing' | 'shaky' | 'sure'>('shaky')

  return (
    <div className="min-h-screen bg-canvas text-text-primary">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border-subtle bg-canvas/95 px-5 backdrop-blur-sm sm:px-8">
        <Link
          to="/"
          className="flex items-center gap-2 text-sm font-semibold tracking-tight text-text-primary"
          translate="no"
        >
          <BookOpen className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>Ospre</span>
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-4 text-xs font-medium">
          <Link to="/home" className="text-text-secondary hover:text-text-primary">
            Library
          </Link>
          <Link to="/mock-tests" className="text-text-secondary hover:text-text-primary">
            Mock Tests
          </Link>
          <Link to="/settings" className="hidden text-text-secondary hover:text-text-primary sm:inline">
            Style
          </Link>
          <Link
            to="/home"
            className="rounded bg-accent px-3 py-1.5 font-semibold text-[#0b1116] hover:bg-[var(--accent-primary-hover)]"
          >
            Open Notes
          </Link>
        </nav>
      </header>

      <main id="main-content" className="mx-auto max-w-6xl px-5 py-14 sm:px-8 lg:py-22">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="lg:col-span-6"
          >
            <h1 className="font-prose text-4xl font-medium leading-[1.12] tracking-tight text-text-primary sm:text-5xl">
              Read your plain Markdown notes. Recall what matters on the spot.
            </h1>

            <p className="mt-5 max-w-[50ch] text-base leading-relaxed text-text-secondary">
              Ospre keeps every <code className="rounded border border-border-subtle bg-surface px-1.5 py-0.5 font-mono text-xs text-text-primary">.md</code> file untouched while layering active recall, smart in-note doubt lookup, persistent highlights, and 7-color checkpoints right beside your prose.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/home"
                className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-[#0b1116] hover:bg-[var(--accent-primary-hover)]"
              >
                <Library className="h-4 w-4" aria-hidden="true" />
                Open Library
              </Link>
              <Link
                to="/note/$noteId"
                params={{ noteId: 'bio-cell-04' }}
                className="inline-flex items-center gap-2 rounded-md border border-border-strong bg-surface px-5 py-2.5 text-sm font-medium text-text-primary hover:bg-surface-hover"
              >
                <BookOpen className="h-4 w-4 text-accent" aria-hidden="true" />
                Open Sample Note
              </Link>
            </div>
          </motion.section>

          <motion.section
            aria-label="Interactive recall preview"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08, ease: 'easeOut' }}
            className="lg:col-span-6"
          >
            <div className="rounded-lg border border-border-strong bg-surface p-6 sm:p-7">
              <div className="mb-4 flex items-center justify-between border-b border-border-subtle pb-3 text-xs text-text-muted">
                <span>Biology · Cell Structure & Energy</span>
                <span className="font-mono text-[11px]">bio-cell-04.md</span>
              </div>

              <p className="font-prose text-lg leading-[1.7] text-text-primary">
                Protons flow back into the matrix down their concentration gradient exclusively through{' '}
                {revealed ? (
                  <mark className="rounded bg-[var(--hl-recall-sure)]/25 px-1 text-text-primary">
                    ATP synthase
                  </mark>
                ) : (
                  <button
                    type="button"
                    onClick={() => setRevealed(true)}
                    className="ospre-recall-mask cursor-pointer align-baseline text-text-primary"
                    aria-label="Reveal hidden concept"
                  >
                    ATP synthase
                  </button>
                )}
                , driving rotational catalysis that phosphorylates ADP into ATP.
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-text-muted">Confidence:</span>
                  {(['guessing', 'shaky', 'sure'] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={confidence === level}
                      onClick={() => setConfidence(level)}
                      className={`rounded border px-2 py-1 text-[11px] font-medium capitalize ${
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
                  onClick={() => setRevealed((r) => !r)}
                  className="inline-flex items-center gap-1.5 rounded border border-border-strong bg-canvas px-3 py-1 text-xs font-medium text-text-primary hover:border-accent"
                >
                  <Eye className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  {revealed ? 'Mask Again' : 'Reveal Answer'}
                </button>
              </div>
            </div>
          </motion.section>
        </div>

        <section
          aria-label="Core capabilities"
          className="mt-20 grid gap-8 border-t border-border-subtle pt-12 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <FileCode2 className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="mt-3 text-sm font-semibold text-text-primary">Untouched Markdown</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-text-secondary">
              Reading, highlighting, doubting, and recalling never mutate your source file. Edit only when you toggle Edit Mode.
            </p>
          </div>
          <div>
            <HelpCircle className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="mt-3 text-sm font-semibold text-text-primary">In-Note Doubt Lookup</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-text-secondary">
              Searches definitions, contrasts, and bold concepts inside the note itself—hiding answers until you are ready to reveal.
            </p>
          </div>
          <div>
            <Brain className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="mt-3 text-sm font-semibold text-text-primary">Active Recall + FSRS</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-text-secondary">
              Write, Speak, or Scan (local OCR). Pair attempts with confidence checks to flag high-confidence misses early.
            </p>
          </div>
          <div>
            <Bookmark className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="mt-3 text-sm font-semibold text-text-primary">Drag-to-Drawer Checkpoints</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-text-secondary">
              Drag text straight into your bookmarks panel for quick 7-color checkpoints anchored smoothly as text reflows.
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
