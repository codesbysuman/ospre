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
import { DownloadSkillLink } from '~/components/AppShell/DownloadSkillLink'
import {
  DEFAULT_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  canonicalLink,
  pageMeta,
} from '~/core/seo/site'

const TITLE = 'Ospre — Study Smarter with the Notes You Already Have'

const DESCRIPTION =
  'Read, highlight, bookmark, and test yourself on your Markdown notes in one local-first app. Your notes stay private on your device.'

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
    title: 'Interactive study blocks',
    description: 'Embed clickable or static MCQ, Q&A, True/False, and flashcard blocks directly inside your notes.',
  },
  {
    icon: MessageCircleQuestion,
    title: 'Clickable definitions',
    description: 'Add key term definitions in Markdown frontmatter so they become clickable right inside your note.',
  },
  {
    icon: Volume2,
    title: 'Read the way you like',
    description: 'Adjust text size and reading colors, or have your notes read aloud to you.',
  },
]

const STEPS = [
  {
    title: 'Import your notes',
    description:
      'Drop in standard Markdown files or paste text. Frontmatter and headings are parsed into a clean library and outline.',
  },
  {
    title: 'Read with tools that stick',
    description:
      'Use highlights, up to seven color-coded bookmarks, focus mode, search, text-to-speech, and clickable frontmatter definitions.',
  },
  {
    title: 'Practice and remember',
    description:
      'Blur key phrases in place with Recall, answer inline MCQ/Q&A/True-False/flashcard blocks, and schedule review with spaced repetition—all without changing your source file.',
  },
]

const FAQ = [
  {
    question: 'Does Ospre upload my notes?',
    answer:
      'No. Ospre is local-first: your Markdown files, highlights, bookmarks, and practice history stay in your browser on your device.',
  },
  {
    question: 'What file types can I study?',
    answer:
      'Import standard Markdown (.md) files or paste Markdown directly. Optional YAML frontmatter for subject, topic, tags, and source is read automatically.',
  },
  {
    question: 'How does active recall work while reading?',
    answer:
      'Select key terms or passages to hide them with Recall, mark whether you were sure, shaky, or guessing, and review missed ideas later from your weak spots.',
  },
  {
    question: 'Can I include practice questions inside my notes?',
    answer:
      'Yes. Embed interactive or static MCQ, Q&A, True/False, and flashcard fenced blocks directly inside any Markdown note.',
  },
  {
    question: 'Is Ospre free to use?',
    answer:
      'Yes. Ospre runs locally in modern browsers and is free to use, with no account or upload required.',
  },
]

const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: SITE_NAME,
      description: DEFAULT_DESCRIPTION,
      inLanguage: 'en',
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${SITE_URL}/#software`,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Any modern web browser',
      browserRequirements: 'Requires JavaScript and a modern browser with local storage support.',
      description: DEFAULT_DESCRIPTION,
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      featureList: FEATURES.map((feature) => feature.title),
      publisher: { '@id': `${SITE_URL}/#website` },
    },
    {
      '@type': 'FAQPage',
      '@id': `${SITE_URL}/#faq`,
      mainEntity: FAQ.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
    },
  ],
}

export const Route = createFileRoute('/')({
  head: () => ({
    meta: pageMeta({ title: TITLE, description: DESCRIPTION, path: '/' }),
    links: [canonicalLink('/')],
    scripts: [
      {
        type: 'application/ld+json',
        children: JSON.stringify(STRUCTURED_DATA).replace(/</g, '\\u003c'),
      },
    ],
  }),
  component: LandingPage,
})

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
            <DownloadSkillLink
              className="inline-flex items-center gap-2 rounded-md border border-border-strong bg-surface px-5 py-2.5 text-sm font-medium text-text-primary hover:bg-surface-hover"
              iconClassName="h-4 w-4 text-accent"
            />
            <a
              href="#features"
              className="inline-flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-text-secondary hover:text-text-primary"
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

        <section aria-labelledby="how-it-works-heading" className="mt-16 lg:mt-24">
          <h2
            id="how-it-works-heading"
            className="text-xl font-semibold tracking-tight text-text-primary"
          >
            How Ospre works
          </h2>
          <p className="mt-1.5 text-sm text-text-secondary">
            A simple reading and recall loop built around the Markdown notes you already keep.
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {STEPS.map((step) => (
              <article
                key={step.title}
                className="rounded-lg border border-border-subtle bg-surface p-5"
              >
                <h3 className="text-sm font-semibold text-text-primary">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                  {step.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="faq-heading" className="mt-16 lg:mt-24">
          <h2
            id="faq-heading"
            className="text-xl font-semibold tracking-tight text-text-primary"
          >
            Questions, answered
          </h2>
          <p className="mt-1.5 text-sm text-text-secondary">
            Everything you need to know before opening your library.
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {FAQ.map((item) => (
              <article
                key={item.question}
                className="rounded-lg border border-border-subtle bg-surface p-5"
              >
                <h3 className="text-sm font-semibold text-text-primary">{item.question}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">{item.answer}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border-subtle px-5 py-8 text-center text-xs text-text-muted sm:px-8">
        <p>Ospre — your notes stay private on your device.</p>
      </footer>
    </div>
  )
}
