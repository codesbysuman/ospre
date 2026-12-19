import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft, RotateCcw } from 'lucide-react'
import { useReaderSettings } from '~/components/Reader/useReaderSettings'
import { MobileDock } from '~/components/AppShell/MobileDock'
import type { ReaderColorTokens } from '~/core/storage/types'
import { PRIVATE_ROBOTS, canonicalLink, pageMeta } from '~/core/seo/site'

export const Route = createFileRoute('/settings')({
  head: () => ({
    meta: pageMeta({
      title: 'Reading Preferences — Ospre',
      description:
        'Customize Ospre reading colors, text scale, and highlight tokens for your local study workspace.',
      path: '/settings',
      robots: PRIVATE_ROBOTS,
    }),
    links: [canonicalLink('/settings')],
  }),
  component: ProfileSettingsPage,
})

const COLOR_FIELDS: Array<{
  key: keyof ReaderColorTokens
  label: string
}> = [
  { key: 'hlRecallSure', label: 'Recall · Sure' },
  { key: 'hlRecallShaky', label: 'Recall · Shaky' },
  { key: 'hlRecallMiss', label: 'Recall · Miss' },
  { key: 'mdH2Color', label: 'Headings (H2)' },
  { key: 'mdBlockquoteBorder', label: 'Blockquote Border' },
  { key: 'mdCodeBg', label: 'Code Surface' },
  { key: 'mdLinkColor', label: 'Links' },
]

function ProfileSettingsPage() {
  const { settings, updateColor, resetColors, setFontScale } = useReaderSettings()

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
          <Link to="/mock-tests" className="hover:text-text-primary">Tests</Link>
          <Link to="/settings" className="text-text-primary">Profile</Link>
        </nav>

        <button
          type="button"
          onClick={resetColors}
          className="inline-flex items-center gap-1 rounded border border-border-subtle bg-surface px-2.5 py-1 text-xs font-medium text-text-secondary hover:border-border-strong hover:text-text-primary"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Reset
        </button>
      </header>

      <main id="main-content" className="mx-auto max-w-2xl space-y-6 px-5 py-8">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Profile &amp; Reader</h1>
        </div>

        <section className="rounded-lg border border-border-subtle bg-surface p-4">
          <label htmlFor="font-scale-range" className="flex items-center justify-between text-xs font-medium text-text-primary">
            <span>Reading Font Scale</span>
            <span className="tabular-nums text-text-secondary">{Math.round(settings.fontScale * 100)}%</span>
          </label>
          <input
            id="font-scale-range"
            type="range"
            min={0.85}
            max={1.4}
            step={0.05}
            value={settings.fontScale}
            onChange={(e) => setFontScale(Number(e.target.value))}
            className="mt-3 w-full accent-(--accent-primary)"
          />
        </section>

        <section className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface">
          {COLOR_FIELDS.map(({ key, label }) => (
            <div key={key} className="flex items-center justify-between gap-3 px-4 py-3">
              <label htmlFor={`color-${key}`} className="text-xs font-medium text-text-primary">
                {label}
              </label>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[11px] text-text-muted">
                  {settings.colors[key]}
                </span>
                <input
                  id={`color-${key}`}
                  type="color"
                  value={settings.colors[key]}
                  onChange={(e) => updateColor(key, e.target.value)}
                  className="h-6 w-8 cursor-pointer rounded border border-border-strong bg-canvas p-0.5"
                />
              </div>
            </div>
          ))}
        </section>
      </main>

      <MobileDock />
    </div>
  )
}
