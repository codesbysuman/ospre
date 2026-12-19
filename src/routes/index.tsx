import { createFileRoute, Link } from '@tanstack/react-router'
import {
  BookOpen,
  Brain,
  ClipboardCheck,
  Highlighter,
  Library,
  MessageCircleQuestion,
  Search,
  Volume2,
} from 'lucide-react'

export const Route = createFileRoute('/')({
  component: LandingPage,
})

const FEATURES = [
  {
    icon: Search,
    title: 'Your notes in one place',
    description: 'Sort notes by subject, search them quickly, and pick up where you left off.',
  },
  {
    icon: Highlighter,
    title: 'Mark what matters',
    description: 'Highlight important ideas in your favorite colors and bookmark the exact spot you want to revisit.',
  },
  {
    icon: Brain,
    title: 'Practice while you read',
    description: 'Hide key terms and test yourself on the spot, then note whether you were guessing, shaky, or sure.',
  },
  {
    icon: ClipboardCheck,
    title: 'Turn notes into tests',
    description: 'Practice with multiple-choice questions, short answers, and flashcards, and revisit the spots that need more work.',
  },
  {
    icon: MessageCircleQuestion,
    title: 'Clear up doubts quickly',
    description: 'Get a clear explanation for a tricky word or sentence without leaving your note.',
  },
  {
    icon: Volume2,
    title: 'Read the way you like',
    description: 'Adjust text size and reading colors, or have your notes read aloud to you.',
  },
]

function LandingPage() {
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

        <Link
          to="/home"
          className="inline-flex items-center gap-1.5 rounded bg-accent px-3 py-1.5 text-xs font-semibold text-[#0b1116] hover:bg-(--accent-primary-hover)"
        >
          <Library className="h-3.5 w-3.5" aria-hidden="true" />
          Open Library
        </Link>
      </header>

      <main id="main-content" className="mx-auto max-w-5xl px-5 py-16 sm:px-8 lg:py-24">
        <section className="max-w-2xl">
          <h1 className="font-prose text-4xl font-medium leading-[1.12] tracking-tight text-text-primary sm:text-5xl">
            Study smarter with the notes you already have.
          </h1>
          <p className="mt-5 max-w-[52ch] text-base leading-relaxed text-text-secondary">
            Read, highlight, bookmark, and test yourself in one simple place. Your notes stay private on your device.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/home"
              className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-[#0b1116] hover:bg-(--accent-primary-hover)"
            >
              <Library className="h-4 w-4" aria-hidden="true" />
              Open Library
            </Link>
            <a
              href="#features"
              className="inline-flex items-center gap-2 rounded-md border border-border-strong bg-surface px-5 py-2.5 text-sm font-medium text-text-primary hover:bg-surface-hover"
            >
              See what you can do
            </a>
          </div>
        </section>

        <section id="features" aria-labelledby="features-heading" className="mt-16 scroll-mt-20 lg:mt-24">
          <h2 id="features-heading" className="text-xl font-semibold tracking-tight text-text-primary">
            What you can do
          </h2>
          <p className="mt-1.5 text-sm text-text-secondary">
            Everything here is built to help you understand and remember more.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <article
                key={title}
                className="rounded-lg border border-border-subtle bg-surface p-5"
              >
                <Icon className="h-5 w-5 text-accent" aria-hidden="true" />
                <h3 className="mt-3 text-sm font-semibold text-text-primary">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">{description}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
