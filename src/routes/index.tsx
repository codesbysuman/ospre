import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { motion } from 'motion/react'
import { BookOpen, Eye, Library } from 'lucide-react'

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

        <nav aria-label="Primary navigation" className="flex items-center gap-5 text-xs font-medium">
          <Link to="/home" className="text-text-secondary hover:text-text-primary">
            Home
          </Link>
          <Link to="/mock-tests" className="text-text-secondary hover:text-text-primary">
            Tests
          </Link>
          <Link to="/settings" className="hidden text-text-secondary hover:text-text-primary sm:inline">
            Profile
          </Link>
          <Link
            to="/home"
            className="rounded bg-accent px-3 py-1.5 font-semibold text-[#0b1116] hover:bg-(--accent-primary-hover)"
          >
            Open Notes
          </Link>
        </nav>
      </header>

      <main id="main-content" className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="lg:col-span-6"
          >
            <h1 className="font-prose text-4xl font-medium leading-[1.12] tracking-tight text-text-primary sm:text-5xl">
              Active recall directly inside your Markdown notes.
            </h1>

            <p className="mt-5 max-w-[46ch] text-base leading-relaxed text-text-secondary">
              Local-first, zero-clutter study reader. Highlight, resolve doubts, test yourself, and place tactile bookmarks without altering a single byte of your <code className="rounded border border-border-subtle bg-surface px-1.5 py-0.5 font-mono text-xs text-text-primary">.md</code> files.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/home"
                className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-[#0b1116] hover:bg-(--accent-primary-hover)"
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
                Sample Note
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
                  <mark className="rounded bg-(--hl-recall-sure)/25 px-1 text-text-primary">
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
                          ? 'border-accent bg-(--accent-primary-muted) text-accent'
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
                  {revealed ? 'Mask' : 'Reveal'}
                </button>
              </div>
            </div>
          </motion.section>
        </div>
      </main>
    </div>
  )
}
