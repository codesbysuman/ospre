import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  BookOpen,
  Eye,
  FilePlus2,
  Minus,
  PanelBottomOpen,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import type { NoteRecord } from '~/core/storage/types'
import { NoteSwitcher } from './NoteSwitcher'
import { ResponsiveMenu } from '~/components/Drawer/ResponsiveMenu'

interface TopBarProps {
  notes: NoteRecord[]
  activeNoteId: string
  mode: 'read' | 'edit'
  fontScale: number
  focusMode: boolean
  indexDrawerOpen: boolean
  bookmarksSheetOpen: boolean
  onSelectNote: (noteId: string) => void
  onOpenImport: () => void
  onOpenSearch: () => void
  onToggleMode: () => void
  onDecreaseFont: () => void
  onResetFont: () => void
  onIncreaseFont: () => void
  onToggleFocus: () => void
  onOpenUnifiedSheet: () => void
}

export function TopBar({
  notes,
  activeNoteId,
  mode,
  fontScale,
  focusMode,
  indexDrawerOpen,
  bookmarksSheetOpen,
  onSelectNote,
  onOpenImport,
  onOpenSearch,
  onToggleMode,
  onDecreaseFont,
  onResetFont,
  onIncreaseFont,
  onToggleFocus,
  onOpenUnifiedSheet,
}: TopBarProps) {
  const [toolsOpen, setToolsOpen] = useState(false)

  return (
    <header className="sticky top-0 z-30 flex h-12 items-center justify-between gap-2 border-b border-border-subtle bg-canvas/95 px-3 backdrop-blur-sm sm:px-5">
      {/* Left: Brand + Note Switcher */}
      <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-1.5 text-sm font-semibold tracking-tight text-text-primary hover:text-accent"
          translate="no"
        >
          <BookOpen className="h-4 w-4 text-accent" aria-hidden="true" />
          <span className="hidden lg:inline">Ospre</span>
        </Link>

        <span className="hidden h-4 w-px bg-border-subtle sm:inline-block" aria-hidden="true" />

        <NoteSwitcher
          notes={notes}
          activeNoteId={activeNoteId}
          onSelectNote={onSelectNote}
        />
      </div>

      {/* Center: Clean text-only desktop navigation */}
      <nav
        aria-label="Primary navigation"
        className="hidden items-center gap-5 text-xs font-medium text-text-secondary md:flex"
      >
        <Link to="/home" className="hover:text-text-primary">
          Home
        </Link>
        <Link to="/mock-tests" className="hover:text-text-primary">
          Tests
        </Link>
        <Link to="/settings" className="hover:text-text-primary">
          Profile
        </Link>
      </nav>

      {/* Right: Search + Tools menu + Mobile/Compact sheets */}
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onOpenSearch}
          title="Search all notes (⌘ K)"
          aria-label="Search notes (Command K)"
          className="inline-flex h-7 items-center gap-1.5 rounded border border-border-subtle bg-surface px-2 text-xs text-text-secondary hover:border-border-strong hover:text-text-primary"
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden lg:inline">Search</span>
        </button>

        <div className="relative hidden md:block">
          <button
            type="button"
            onClick={() => setToolsOpen((o) => !o)}
            aria-haspopup="dialog"
            aria-expanded={toolsOpen}
            title="Reader tools (Focus, Edit, Import, Font size)"
            aria-label="Open reader tools"
            className={`inline-flex h-7 items-center gap-1 rounded border px-2 text-xs ${
              toolsOpen || mode === 'edit' || focusMode
                ? 'border-accent bg-[var(--accent-primary-muted)] text-accent'
                : 'border-border-subtle bg-surface text-text-secondary hover:text-text-primary'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">Tools</span>
          </button>

          <ResponsiveMenu
            open={toolsOpen}
            title="Reader Tools"
            ariaLabel="Reader tools menu"
            align="right"
            onClose={() => setToolsOpen(false)}
          >
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between rounded-md border border-border-subtle bg-canvas/60 px-2.5 py-2">
                <span className="text-text-secondary">Font Size</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onDecreaseFont}
                    aria-label="Decrease font size"
                    className="inline-flex h-6 w-6 items-center justify-center rounded border border-border-subtle bg-surface text-text-secondary hover:text-text-primary"
                  >
                    <Minus className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={onResetFont}
                    className="min-w-[2.6rem] text-center text-[11px] font-medium tabular-nums text-text-primary"
                  >
                    {Math.round(fontScale * 100)}%
                  </button>
                  <button
                    type="button"
                    onClick={onIncreaseFont}
                    aria-label="Increase font size"
                    className="inline-flex h-6 w-6 items-center justify-center rounded border border-border-subtle bg-surface text-text-secondary hover:text-text-primary"
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onToggleFocus()
                  setToolsOpen(false)
                }}
                className={`flex w-full items-center gap-2 rounded-md border px-2.5 py-2 text-left transition-colors ${
                  focusMode
                    ? 'border-accent/50 bg-[var(--accent-primary-muted)] text-accent'
                    : 'border-border-subtle bg-canvas/60 text-text-primary hover:bg-surface-hover'
                }`}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{focusMode ? 'Disable Focus / Dim Mode' : 'Enable Focus / Dim Mode'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onToggleMode()
                  setToolsOpen(false)
                }}
                className="flex w-full items-center gap-2 rounded-md border border-border-subtle bg-canvas/60 px-2.5 py-2 text-left text-text-primary hover:bg-surface-hover"
              >
                <Pencil className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>{mode === 'edit' ? 'Return to Read Mode' : 'Edit Raw Markdown'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenImport()
                  setToolsOpen(false)
                }}
                className="flex w-full items-center gap-2 rounded-md border border-border-subtle bg-canvas/60 px-2.5 py-2 text-left text-text-primary hover:bg-surface-hover"
              >
                <FilePlus2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Import or Paste Note</span>
              </button>

              <div className="mt-2 flex items-center justify-around border-t border-border-subtle pt-2 md:hidden">
                <Link
                  to="/home"
                  onClick={() => setToolsOpen(false)}
                  className="text-xs font-medium text-text-secondary hover:text-text-primary"
                >
                  Home
                </Link>
                <Link
                  to="/mock-tests"
                  onClick={() => setToolsOpen(false)}
                  className="text-xs font-medium text-text-secondary hover:text-text-primary"
                >
                  Tests
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setToolsOpen(false)}
                  className="text-xs font-medium text-text-secondary hover:text-text-primary"
                >
                  Profile
                </Link>
              </div>
            </div>
          </ResponsiveMenu>
        </div>

        <button
          type="button"
          onClick={onOpenUnifiedSheet}
          aria-expanded={indexDrawerOpen || bookmarksSheetOpen}
          title="Open Index, Bookmarks & Tools"
          aria-label="Open Index, Bookmarks and Tools sheet"
          className={`inline-flex h-7 w-7 items-center justify-center rounded border xl:hidden ${
            indexDrawerOpen || bookmarksSheetOpen
              ? 'border-accent bg-[var(--accent-primary-muted)] text-accent'
              : 'border-border-subtle bg-surface text-text-secondary hover:text-text-primary'
          }`}
        >
          <PanelBottomOpen className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </header>
  )
}
