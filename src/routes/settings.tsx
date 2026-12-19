import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft, RotateCcw } from 'lucide-react'
import { useReaderSettings } from '~/components/Reader/useReaderSettings'
import { MobileDock } from '~/components/AppShell/MobileDock'
import type { ReaderColorTokens } from '~/core/storage/types'

export const Route = createFileRoute('/settings')({
  component: SettingsPage,
})

const COLOR_FIELDS: Array<{
  key: keyof ReaderColorTokens
  label: string
  hint: string
}> = [
  { key: 'hlRecallSure', label: 'Recall: Sure', hint: 'High-confidence correct retrieval tint' },
  { key: 'hlRecallShaky', label: 'Recall: Shaky', hint: 'Partial recall or search highlight tint' },
  { key: 'hlRecallMiss', label: 'Recall: Miss', hint: 'Missed recall or Weak Spot marker' },
  { key: 'mdH2Color', label: 'Section Headings (H2)', hint: 'Primary chapter divider headings' },
  { key: 'mdBlockquoteBorder', label: 'Blockquote Border', hint: 'Left rule on callout quotes' },
  { key: 'mdCodeBg', label: 'Code Block Surface', hint: 'Background for inline & fenced code' },
  { key: 'mdLinkColor', label: 'Markdown Links', hint: 'Inline link color inside notes' },
]

function SettingsPage() {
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
          Reset Defaults
        </button>
      </header>

      <main id="main-content" className="mx-auto grid max-w-5xl gap-8 px-5 py-8 lg:grid-cols-2">
        <section className="space-y-5">
          <div>
            <h1 className="text-lg font-semibold text-text-primary">Dark Theme Tokens</h1>
            <p className="mt-1 text-xs text-text-secondary">
              Changes update CSS custom properties live without re-parsing your Markdown files.
            </p>
          </div>

          <div className="rounded-lg border border-border-subtle bg-surface p-4">
            <label htmlFor="font-scale-range" className="flex items-center justify-between text-xs font-medium text-text-primary">
              <span>Base Reading Font Scale</span>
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
              className="mt-3 w-full accent-[var(--accent-primary)]"
            />
          </div>

          <div className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface">
            {COLOR_FIELDS.map(({ key, label, hint }) => (
              <div key={key} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <label htmlFor={`color-${key}`} className="block text-xs font-medium text-text-primary">
                    {label}
                  </label>
                  <p className="text-[11px] text-text-muted">{hint}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono text-[11px] text-text-secondary">
                    {settings.colors[key]}
                  </span>
                  <input
                    id={`color-${key}`}
                    type="color"
                    value={settings.colors[key]}
                    onChange={(e) => updateColor(key, e.target.value)}
                    className="h-7 w-9 cursor-pointer rounded border border-border-strong bg-canvas p-0.5"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-text-secondary">Live Preview</h2>
          <div className="rounded-lg border border-border-subtle bg-surface/40 p-6">
            <div className="ospre-prose">
              <h2>Mitochondria & Oxidative Phosphorylation</h2>
              <p>
                Cristae expand the inner membrane surface area for{' '}
                <a href="#preview">ATP synthase complexes</a>. Use active recall to test{' '}
                <code>H+</code> proton gradient flow.
              </p>
              <blockquote>
                High-confidence errors are flagged immediately for spaced repetition.
              </blockquote>
              <div className="mt-4 flex flex-wrap gap-2 font-sans text-xs">
                <span
                  className="rounded px-2.5 py-1 font-medium text-[#111317]"
                  style={{ backgroundColor: 'var(--hl-recall-sure)' }}
                >
                  Sure
                </span>
                <span
                  className="rounded px-2.5 py-1 font-medium text-[#111317]"
                  style={{ backgroundColor: 'var(--hl-recall-shaky)' }}
                >
                  Shaky
                </span>
                <span
                  className="rounded px-2.5 py-1 font-medium text-[#111317]"
                  style={{ backgroundColor: 'var(--hl-recall-miss)' }}
                >
                  Miss
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>
      <MobileDock />
    </div>
  )
}
