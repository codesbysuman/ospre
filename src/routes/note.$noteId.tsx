import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig } from 'motion/react'
import { Eye, FilePlus2, Pencil } from 'lucide-react'
import { dbClient } from '~/core/storage/db-client'
import type {
  BookmarkRecord,
  HighlightRecord,
  NoteRecord,
  StudyItemRecord,
} from '~/core/storage/types'
import type { FrontmatterDoubt } from '~/core/markdown/frontmatter'
import { invalidateNoteCache, renderMarkdownOnce } from '~/core/markdown/render'
import { resolveSelectionContext, type ResolvedContext } from '~/core/context-resolver/resolver'
import { captureHighlightAnchor, type HighlightAnchor } from '~/core/highlights/anchor'
import { generateBookmarkMeta, generateShortTitle } from '~/core/context-resolver/short-title'
import { TopBar } from '~/components/AppShell/TopBar'
import { MobileDock } from '~/components/AppShell/MobileDock'
import { MarkdownView } from '~/components/Reader/MarkdownView'
import { EditModeEditor } from '~/components/Reader/EditModeEditor'
import { SelectionBar, type SelectionRect } from '~/components/Reader/SelectionBar'
import { AntiRereadNudge } from '~/components/Reader/AntiRereadNudge'
import { useReaderSettings } from '~/components/Reader/useReaderSettings'
import { BookmarksTab } from '~/components/Drawer/BookmarksTab'
import { BottomSheet } from '~/components/Drawer/BottomSheet'
import { IndexTab } from '~/components/Drawer/IndexTab'
import { BookmarkRibbonRail } from '~/components/Drawer/BookmarkRibbonRail'
import { FindInNoteBar } from '~/components/Search/FindInNoteBar'
import { ReadAloudBar } from '~/components/Recall/ReadAloudBar'
import { DoubtPopover } from '~/components/Recall/DoubtPopover'
import { PRIVATE_ROBOTS } from '~/core/seo/site'

const ImportModal = lazy(() =>
  import('~/components/AppShell/ImportModal').then((m) => ({ default: m.ImportModal })),
)
const GlobalSearchModal = lazy(() =>
  import('~/components/Search/GlobalSearchModal').then((m) => ({ default: m.GlobalSearchModal })),
)
const InlineRecallCard = lazy(() =>
  import('~/components/Recall/InlineRecallCard').then((m) => ({ default: m.InlineRecallCard })),
)

export const Route = createFileRoute('/note/$noteId')({
  head: () => ({
    meta: [
      { title: 'Note Reader — Ospre' },
      {
        name: 'description',
        content:
          'Read, highlight, bookmark, and test yourself on your Markdown notes with Ospre.',
      },
      { name: 'robots', content: PRIVATE_ROBOTS },
    ],
  }),
  component: ReaderWorkspace,
})

function ReaderWorkspace() {
  const { noteId } = Route.useParams()
  const navigate = useNavigate()
  const articleRef = useRef<HTMLElement | null>(null)

  const { settings, setFontScale, toggleFocusMode } = useReaderSettings()
  const [notes, setNotes] = useState<NoteRecord[]>([])
  const [mode, setMode] = useState<'read' | 'edit'>('read')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetTab, setSheetTab] = useState<'bookmarks' | 'index' | 'tools'>('bookmarks')
  const [isDraggingText, setIsDraggingText] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [importMounted, setImportMounted] = useState(false)
  const openImport = () => {
    setImportMounted(true)
    setImportOpen(true)
  }
  const [searchOpen, setSearchOpen] = useState(false)
  const [findOpen, setFindOpen] = useState(false)
  const [findQuery, setFindQuery] = useState('')
  const [findCount, setFindCount] = useState(0)
  const [findIndex, setFindIndex] = useState(0)
  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>([])
  const [highlights, setHighlights] = useState<HighlightRecord[]>([])
  const [studyItems, setStudyItems] = useState<StudyItemRecord[]>([])
  const [recallCount, setRecallCount] = useState(0)
  const [nudgeDismissed, setNudgeDismissed] = useState(false)
  const [activeHeadingId, setActiveHeadingId] = useState('')
  const [toast, setToast] = useState<string | null>(null)

  // Selection & active recall states
  const [selectionRect, setSelectionRect] = useState<SelectionRect | null>(null)
  const [resolvedCtx, setResolvedCtx] = useState<ResolvedContext | null>(null)
  const pendingRangeRef = useRef<Range | null>(null)
  const [highlightColor, setHighlightColor] = useState<string>('#d49b4b')
  const [readAloudText, setReadAloudText] = useState<string | null>(null)
  const [doubtCtx, setDoubtCtx] = useState<ResolvedContext | null>(null)
  const [recallCtx, setRecallCtx] = useState<ResolvedContext | null>(null)
  const [recallAnchor, setRecallAnchor] = useState<HighlightAnchor | null>(null)
  const [recallRevealed, setRecallRevealed] = useState(false)

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800)
  }, [])

  // Load library notes
  useEffect(() => {
    let active = true
    dbClient.listNotes().then((list) => {
      if (!active) return
      setNotes(list)
    })
    return () => {
      active = false
    }
  }, [noteId])

  const autoResumedRef = useRef<string | null>(null)

  // Load active note state & auto-resume at most recent bookmark line on open/reload
  useEffect(() => {
    if (!noteId) return
    let active = true
    Promise.all([
      dbClient.recordNoteOpen(noteId),
      dbClient.listBookmarks(noteId),
      dbClient.listHighlights(noteId),
      dbClient.listStudyItems(noteId),
      dbClient.listRecallLogs(noteId),
    ]).then(([opened, bms, hls, items, logs]) => {
      if (!active) return
      if (opened) setNotes((prev) => prev.map((n) => (n.id === opened.id ? opened : n)))
      setBookmarks(bms)
      setHighlights(hls)
      setStudyItems(items)
      setRecallCount(logs.length)
      setNudgeDismissed(false)
      setSelectionRect(null)
      setResolvedCtx(null)
      setDoubtCtx(null)
      setRecallCtx(null)

      if (autoResumedRef.current !== noteId) {
        autoResumedRef.current = noteId
        let softRatio = NaN
        let softText = ''
        if (opened?.lastScrollAnchor) {
          try {
            const parsed = JSON.parse(opened.lastScrollAnchor) as { ratio?: number; text?: string }
            if (typeof parsed.ratio === 'number') softRatio = parsed.ratio
            if (typeof parsed.text === 'string') softText = parsed.text
          } catch {
            softRatio = Number(opened.lastScrollAnchor)
          }
        }

        const latestBm = bms.length > 0
          ? [...bms].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
          : null
        const targetRatio = Number.isFinite(softRatio) && softRatio > 0.01
          ? softRatio
          : latestBm?.approxRatio ?? 0
        const targetText = softText || latestBm?.anchorTextEstimate || ''

        if (targetRatio > 0.01 || targetText) {
          window.setTimeout(() => {
            const article = articleRef.current
            if (article && targetText.length >= 6) {
              const snippet = targetText.slice(0, 36).toLowerCase()
              const blocks = Array.from(article.querySelectorAll('p, h1, h2, h3, h4, li, blockquote'))
              const match = blocks.find((b) =>
                (b.textContent ?? '').replace(/\s+/g, ' ').toLowerCase().includes(snippet),
              )
              if (match) {
                match.scrollIntoView({ behavior: 'smooth', block: 'start' })
                return
              }
            }
            const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
            window.scrollTo({ top: targetRatio * docHeight, behavior: 'smooth' })
          }, 120)
        }
      }
    })
    return () => {
      active = false
    }
  }, [noteId])

  // Save soft bookmark (ratio + nearest visible text snippet) on scroll & mobile/desktop exit
  useEffect(() => {
    if (!noteId || mode !== 'read') return
    let timer: number | undefined
    let cachedBlocks: Element[] | null = null

    const saveCurrentAnchor = () => {
      const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      const ratio = Math.max(0, Math.min(1, window.scrollY / docHeight))
      let text = ''
      const article = articleRef.current
      if (article) {
        if (!cachedBlocks || cachedBlocks.length === 0 || !article.contains(cachedBlocks[0])) {
          cachedBlocks = Array.from(article.querySelectorAll('p, h1, h2, h3, h4, li, blockquote'))
        }
        const topLine = 64
        const visible = cachedBlocks.find((b) => b.getBoundingClientRect().bottom > topLine)
        if (visible) {
          text = (visible.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 80)
        }
      }
      void dbClient.saveScrollAnchor(noteId, JSON.stringify({ ratio: Number(ratio.toFixed(4)), text }))
    }

    const onScroll = () => {
      if (timer !== undefined) window.clearTimeout(timer)
      timer = window.setTimeout(saveCurrentAnchor, 250)
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') saveCurrentAnchor()
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pagehide', saveCurrentAnchor)
    window.addEventListener('beforeunload', saveCurrentAnchor)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      if (timer !== undefined) window.clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pagehide', saveCurrentAnchor)
      window.removeEventListener('beforeunload', saveCurrentAnchor)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [noteId, mode])

  // Dismiss SelectionBar reliably when clicking outside the note viewer, pressing Escape, or clearing selection
  useEffect(() => {
    if (!selectionRect) return

    const dismiss = () => {
      setSelectionRect(null)
      setResolvedCtx(null)
    }

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null
      if (!target) return
      if (target.closest('[data-ospre-selection-bar="true"]')) return
      if (articleRef.current?.contains(target)) return
      dismiss()
    }

    const onSelectionChange = () => {
      const sel = window.getSelection()?.toString().trim() ?? ''
      if (!sel) dismiss()
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss()
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('selectionchange', onSelectionChange)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('selectionchange', onSelectionChange)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [selectionRect])

  // Global Cmd/Ctrl+K search shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const activeNote = useMemo(
    () => notes.find((n) => n.id === noteId) ?? notes[0] ?? null,
    [notes, noteId],
  )

  const rendered = useMemo(() => {
    if (!activeNote) return null
    return renderMarkdownOnce(activeNote.id, activeNote.contentHash, activeNote.rawMd)
  }, [activeNote])

  const knownConcepts = useMemo(() => {
    if (!rendered) return []
    const out = rendered.frontmatter.doubts.map((d) => d.term)
    const boldRe = /\*\*([^*]{3,42})\*\*/g
    let m: RegExpExecArray | null
    while ((m = boldRe.exec(rendered.body)) !== null) out.push(m[1].trim())
    return Array.from(new Set(out))
  }, [rendered])

  // Track visible heading in Index outline
  useEffect(() => {
    if (!rendered || mode !== 'read') return
    const headings = Array.from(articleRef.current?.querySelectorAll('h1[id], h2[id], h3[id]') ?? [])
    if (headings.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting)
        if (visible?.target.id) setActiveHeadingId(visible.target.id)
      },
      { rootMargin: '-56px 0px -70% 0px', threshold: 0.1 },
    )
    headings.forEach((h) => observer.observe(h))
    return () => observer.disconnect()
  }, [rendered, mode])

  const handleSelectNote = (nextId: string, q?: string) => {
    setMode('read')
    void navigate({ to: '/note/$noteId', params: { noteId: nextId } })
    if (q) {
      setFindQuery(q)
      setFindOpen(true)
    }
  }

  const handleImport = async (rawMd: string) => {
    const created = await dbClient.importNote(rawMd)
    const updated = await dbClient.listNotes()
    setNotes(updated)
    handleSelectNote(created.id)
    showToast(`Imported “${created.title}”`)
  }

  const handleSaveEdit = async (nextRawMd: string) => {
    if (!activeNote) return
    const { note, changed } = await dbClient.updateNoteSource(activeNote.id, nextRawMd)
    if (changed) {
      invalidateNoteCache(activeNote.id)
      setNotes((prev) => prev.map((n) => (n.id === note.id ? note : n)))
      showToast('Source saved and index updated')
    } else {
      showToast('No content changes detected')
    }
    setMode('read')
  }

  const handlePointerUp = useCallback(() => {
    const sel = window.getSelection()
    const rawText = sel?.toString() ?? ''
    if (!sel || sel.rangeCount === 0 || !rawText.trim()) {
      setSelectionRect(null)
      setResolvedCtx(null)
      return
    }

    const range = sel.getRangeAt(0)
    const rect = range.getBoundingClientRect()
    if (rect.width === 0 && rect.height === 0) return
    const startContainer =
      range.startContainer.nodeType === Node.TEXT_NODE
        ? range.startContainer.parentElement
        : (range.startContainer as HTMLElement)
    const endContainer =
      range.endContainer.nodeType === Node.TEXT_NODE
        ? range.endContainer.parentElement
        : (range.endContainer as HTMLElement)

    const startBlock = startContainer?.closest('p, li, blockquote, td, th, h1, h2, h3, h4')
    const endBlock = endContainer?.closest('p, li, blockquote, td, th, h1, h2, h3, h4')
    const isMultiBlock = Boolean(startBlock && endBlock && startBlock !== endBlock)
    const isHeading = Boolean(startBlock && /^H[1-4]$/.test(startBlock.tagName))

    const container = startBlock ?? articleRef.current
    const blockText = isMultiBlock || isHeading ? rawText : (container?.textContent ?? rawText)
    const rawStart = isMultiBlock || isHeading ? 0 : Math.max(0, blockText.indexOf(rawText))
    const rawEnd = rawStart + rawText.length

    const boldTerms = Array.from(container?.querySelectorAll('strong') ?? [])
      .map((el) => el.textContent?.trim() ?? '')
      .filter(Boolean)

    const currentHeading =
      rendered?.headings.find((h) => h.id === activeHeadingId)?.text ??
      rendered?.headings[0]?.text ??
      ''

    const ctx = resolveSelectionContext({
      blockText,
      rawStart,
      rawEnd,
      heading: currentHeading,
      nearbyBoldTerms: boldTerms,
      fullNoteBody: rendered?.body ?? '',
    })

    pendingRangeRef.current = range.cloneRange()
    setResolvedCtx(ctx)
    setSelectionRect({
      top: rect.top,
      bottom: rect.bottom,
      left: rect.left,
      width: rect.width,
    })
  }, [rendered, activeHeadingId])

  // Mobile browsers can suppress pointerup after long-press selection, so track selection changes too.
  useEffect(() => {
    let frame = 0
    const onSelectionChange = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        const sel = window.getSelection()
        if (!sel || sel.rangeCount === 0 || !sel.toString().trim()) return
        const range = sel.getRangeAt(0)
        if (!articleRef.current?.contains(range.commonAncestorContainer)) return
        handlePointerUp()
      })
    }
    document.addEventListener('selectionchange', onSelectionChange)
    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener('selectionchange', onSelectionChange)
    }
  }, [handlePointerUp])

  const handleClickDoubtTerm = (doubt: FrontmatterDoubt, enclosingSentence: string) => {
    const currentHeading =
      rendered?.headings.find((h) => h.id === activeHeadingId)?.text ?? activeNote?.title ?? ''
    setDoubtCtx({
      selectedText: doubt.term,
      wasSnapped: false,
      startOffset: 0,
      endOffset: doubt.term.length,
      enclosingSentence,
      neighborContext: enclosingSentence,
      heading: currentHeading,
      shortTitle: generateShortTitle(doubt.term, currentHeading).title,
      suggestion: null,
    })
    setRecallCtx(null)
    setSelectionRect(null)
  }

  const handleDropTextHighlight = async (text: string) => {
    if (!activeNote || !rendered) return
    const currentHeading =
      rendered.headings.find((h) => h.id === activeHeadingId)?.text ?? activeNote.title
    const created = await dbClient.addHighlight({
      noteId: activeNote.id,
      exactText: text,
      heading: currentHeading,
      color: highlightColor,
    })
    setHighlights((prev) =>
      prev.some((h) => h.id === created.id)
        ? prev.map((h) => (h.id === created.id ? created : h))
        : [created, ...prev],
    )
    showToast('Highlighted & saved')
  }

  const capturePendingAnchor = (): HighlightAnchor | null => {
    const article = articleRef.current
    const range = pendingRangeRef.current
    if (!article || !range) return null
    return captureHighlightAnchor(article, range)
  }

  const handleHighlightSelection = async (color: string) => {
    if (!activeNote || !resolvedCtx) return
    const anchor = capturePendingAnchor()
    const created = await dbClient.addHighlight({
      noteId: activeNote.id,
      exactText: anchor?.exactText ?? resolvedCtx.selectedText,
      heading: resolvedCtx.heading,
      color,
      startOffset: anchor?.startOffset,
      endOffset: anchor?.endOffset,
      prefix: anchor?.prefix,
      suffix: anchor?.suffix,
    })
    setHighlights((prev) =>
      prev.some((h) => h.id === created.id)
        ? prev.map((h) => (h.id === created.id ? created : h))
        : [created, ...prev],
    )
    pendingRangeRef.current = null
    setSelectionRect(null)
    window.getSelection()?.removeAllRanges()
    showToast('Highlighted in note')
  }

  const handleJumpToHighlight = (hl: HighlightRecord) => {
    const mark = articleRef.current?.querySelector(
      `mark.ospre-user-highlight[data-highlight-id="${hl.id}"]`,
    )
    if (mark) {
      mark.scrollIntoView({ behavior: 'smooth', block: 'center' })
    } else if (hl.heading) {
      const targetHeading = rendered?.headings.find((h) => h.text === hl.heading)
      if (targetHeading) {
        document.getElementById(targetHeading.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }
    setSheetOpen(false)
  }

  const handleJumpToBookmark = (bm: BookmarkRecord, targetEl?: HTMLElement | null) => {
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' })
      targetEl.classList.add('ospre-bookmark-flash')
      window.setTimeout(() => targetEl.classList.remove('ospre-bookmark-flash'), 1100)
      return
    }
    const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    window.scrollTo({ top: bm.approxRatio * docHeight, behavior: 'smooth' })
  }

  const handlePlaceRibbonBookmark = async (payload: {
    anchorTextEstimate: string
    heading: string
    approxRatio: number
  }) => {
    if (!activeNote) return
    const meta = generateBookmarkMeta(payload.anchorTextEstimate, payload.heading, knownConcepts)
    const created = await dbClient.addBookmark({
      noteId: activeNote.id,
      title: meta.title,
      anchorTextEstimate: payload.anchorTextEstimate,
      heading: payload.heading,
      approxRatio: payload.approxRatio,
    })
    setBookmarks((prev) => [...prev, created])
    showToast(`Bookmark ${created.colorSlot} placed`)
  }

  const handleMoveRibbonBookmark = async (
    bookmarkId: string,
    payload: { anchorTextEstimate: string; heading: string; approxRatio: number },
  ) => {
    await dbClient.updateBookmark(bookmarkId, payload)
    setBookmarks((prev) =>
      prev.map((b) => (b.id === bookmarkId ? { ...b, ...payload } : b)),
    )
    showToast('Bookmark moved')
  }

  const handleJumpToHeading = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setActiveHeadingId(id)
    setSheetOpen(false)
  }

  const handleJumpToStudyItem = (item: StudyItemRecord) => {
    const targetHeading = rendered?.headings.find((h) => h.text === item.heading)
    if (targetHeading) {
      document.getElementById(targetHeading.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    setSheetOpen(false)
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-canvas pb-20 text-text-primary md:pb-0">
        <TopBar
        notes={notes}
        activeNoteId={activeNote?.id ?? noteId}
        mode={mode}
        fontScale={settings.fontScale}
        focusMode={settings.focusMode}
        indexDrawerOpen={sheetOpen && sheetTab === 'index'}
        bookmarksSheetOpen={sheetOpen && sheetTab === 'bookmarks'}
        onSelectNote={(id) => handleSelectNote(id)}
        onOpenImport={openImport}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleMode={() => setMode((m) => (m === 'read' ? 'edit' : 'read'))}
        onDecreaseFont={() => setFontScale(settings.fontScale - 0.08)}
        onResetFont={() => setFontScale(1)}
        onIncreaseFont={() => setFontScale(settings.fontScale + 0.08)}
        onToggleFocus={toggleFocusMode}
        onOpenUnifiedSheet={() => setSheetOpen(true)}
      />

      <div className="flex min-h-[calc(100vh-3rem)]">
        {/* XL Desktop Left Rail: Dedicated Index Outline */}
        {mode === 'read' && (
          <aside
            aria-label="Section index"
            className="sticky top-12 hidden h-[calc(100vh-3rem)] w-60 shrink-0 overflow-y-auto border-r border-border-subtle bg-canvas/80 px-3 py-5 xl:block"
          >
            <div className="mb-3 px-2 text-xs font-semibold text-text-secondary">Index</div>
            <IndexTab
              outline={rendered?.outline ?? []}
              activeHeadingId={activeHeadingId}
              onJumpToHeading={handleJumpToHeading}
            />
          </aside>
        )}

        <main
          id="main-content"
          className="min-w-0 flex-1 px-5 py-8 sm:px-8 md:px-12 lg:py-12 xl:px-12"
        >
          {!activeNote || !rendered ? (
            <div className="mx-auto max-w-[65ch] space-y-4 py-12" role="status" aria-busy="true">
              <div className="h-8 w-2/3 animate-pulse rounded bg-surface" />
              <div className="h-4 w-full animate-pulse rounded bg-surface" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-surface" />
            </div>
          ) : mode === 'edit' ? (
            <EditModeEditor
              initialValue={activeNote.rawMd}
              onSave={handleSaveEdit}
              onCancel={() => setMode('read')}
            />
          ) : (
            <>
              <AnimatePresence>
                {!nudgeDismissed && (
                  <AntiRereadNudge
                    openCount={activeNote.openCount}
                    recallCount={recallCount}
                    onDismiss={() => setNudgeDismissed(true)}
                  />
                )}
              </AnimatePresence>

              {rendered.frontmatter.tags.length > 0 && (
                <div className="mx-auto mb-5 flex max-w-[65ch] flex-wrap items-center gap-2 text-xs text-text-muted">
                  {rendered.frontmatter.subject && (
                    <span className="font-medium text-text-secondary">
                      {rendered.frontmatter.subject}
                    </span>
                  )}
                  {rendered.frontmatter.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-border-subtle bg-surface px-2 py-0.5 text-[11px]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="mx-auto flex w-full max-w-[70ch] items-stretch gap-0 sm:gap-5">
                <BookmarkRibbonRail
                  articleRef={articleRef}
                  bookmarks={bookmarks}
                  renderKey={`${activeNote.id}:${activeNote.contentHash}:${settings.fontScale}`}
                  onPlaceBookmark={(p) => void handlePlaceRibbonBookmark(p)}
                  onMoveBookmark={(id, p) => void handleMoveRibbonBookmark(id, p)}
                  onDeleteBookmark={async (id) => {
                    await dbClient.deleteBookmark(id)
                    setBookmarks((prev) => prev.filter((b) => b.id !== id))
                    showToast('Bookmark removed')
                  }}
                  onJumpToBookmark={handleJumpToBookmark}
                />
                <div className="min-w-0 flex-1">
                  <MarkdownView
                    html={rendered.html}
                    focusMode={settings.focusMode}
                    activeSearchQuery={findOpen ? findQuery : ''}
                    activeMatchIndex={findIndex}
                    blurredRecallText={recallRevealed ? null : (recallCtx?.selectedText ?? null)}
                    blurredRecallAnchor={recallRevealed ? null : recallAnchor}
                    highlights={highlights}
                    frontmatterDoubts={rendered.frontmatter.doubts}
                    onMatchCountChange={setFindCount}
                    onPointerUp={handlePointerUp}
                    onClickDoubtTerm={handleClickDoubtTerm}
                    onDragStartText={() => {
                      setIsDraggingText(true)
                      if (window.innerWidth < 1280) {
                        setSheetTab('bookmarks')
                        setSheetOpen(true)
                      }
                    }}
                    onDragEndText={() => setIsDraggingText(false)}
                    articleRef={articleRef}
                  />
                </div>
              </div>
            </>
          )}
        </main>

        {/* XL Desktop Right Rail: Unified Saved Panel */}
        {mode === 'read' && (
          <aside
            aria-label="Saved highlights and study items"
            className="sticky top-12 hidden h-[calc(100vh-3rem)] w-80 shrink-0 overflow-y-auto border-l border-border-subtle bg-surface/50 px-3.5 py-5 xl:block"
          >
            <BookmarksTab
              highlights={highlights}
              studyItems={studyItems}
              isDraggingText={isDraggingText}
              onDropTextHighlight={handleDropTextHighlight}
              onJumpToHighlight={handleJumpToHighlight}
              onDeleteHighlight={async (id) => {
                await dbClient.deleteHighlight(id)
                setHighlights((prev) => prev.filter((h) => h.id !== id))
              }}
              onJumpToStudyItem={handleJumpToStudyItem}
              onDeleteStudyItem={async (id) => {
                await dbClient.deleteStudyItem(id)
                setStudyItems((prev) => prev.filter((i) => i.id !== id))
              }}
            />
          </aside>
        )}

        {/* Unified Tabbed Bottom Sheet for Mobile/Tablet (< xl) */}
        <BottomSheet
          open={sheetOpen}
          ariaLabel="Reader sheet"
          onClose={() => setSheetOpen(false)}
        >
          <div className="mb-3 flex items-center gap-1 rounded-md border border-border-subtle bg-canvas p-1">
            {([
              { id: 'bookmarks', label: 'Saved' },
              { id: 'index', label: 'Index' },
              { id: 'tools', label: 'Tools' },
            ] as const).map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSheetTab(id)}
                className={`flex-1 rounded py-1.5 text-xs font-medium transition-colors ${
                  sheetTab === id
                    ? 'bg-surface-hover text-text-primary'
                    : 'text-text-muted hover:text-text-secondary'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {sheetTab === 'bookmarks' && (
            <BookmarksTab
              highlights={highlights}
              studyItems={studyItems}
              isDraggingText={isDraggingText}
              onDropTextHighlight={handleDropTextHighlight}
              onJumpToHighlight={handleJumpToHighlight}
              onDeleteHighlight={async (id) => {
                await dbClient.deleteHighlight(id)
                setHighlights((prev) => prev.filter((h) => h.id !== id))
              }}
              onJumpToStudyItem={handleJumpToStudyItem}
              onDeleteStudyItem={async (id) => {
                await dbClient.deleteStudyItem(id)
                setStudyItems((prev) => prev.filter((i) => i.id !== id))
              }}
            />
          )}

          {sheetTab === 'index' && (
            <IndexTab
              outline={rendered?.outline ?? []}
              activeHeadingId={activeHeadingId}
              onJumpToHeading={handleJumpToHeading}
            />
          )}

          {sheetTab === 'tools' && (
            <div className="space-y-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  toggleFocusMode()
                  setSheetOpen(false)
                }}
                className="flex w-full items-center justify-between rounded-md border border-border-subtle bg-canvas px-3 py-2.5 text-text-primary hover:bg-surface-hover"
              >
                <span className="flex items-center gap-2">
                  <Eye className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  Focus / Dim Mode
                </span>
                <span className="text-text-muted">{settings.focusMode ? 'On' : 'Off'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode((m) => (m === 'read' ? 'edit' : 'read'))
                  setSheetOpen(false)
                }}
                className="flex w-full items-center gap-2 rounded-md border border-border-subtle bg-canvas px-3 py-2.5 text-text-primary hover:bg-surface-hover"
              >
                <Pencil className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>{mode === 'edit' ? 'Return to Read Mode' : 'Edit Raw Markdown'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  openImport()
                  setSheetOpen(false)
                }}
                className="flex w-full items-center gap-2 rounded-md border border-border-subtle bg-canvas px-3 py-2.5 text-text-primary hover:bg-surface-hover"
              >
                <FilePlus2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Import or Paste Note</span>
              </button>
            </div>
          )}
        </BottomSheet>
      </div>

      <MobileDock />

      <FindInNoteBar
        open={findOpen}
        query={findQuery}
        matchCount={findCount}
        activeIndex={findIndex}
        onQueryChange={(q) => {
          setFindQuery(q)
          setFindIndex(0)
        }}
        onPrev={() => setFindIndex((i) => (findCount === 0 ? 0 : (i - 1 + findCount) % findCount))}
        onNext={() => setFindIndex((i) => (findCount === 0 ? 0 : (i + 1) % findCount))}
        onClose={() => {
          setFindOpen(false)
          setFindQuery('')
        }}
      />

      {searchOpen && (
        <Suspense fallback={null}>
          <GlobalSearchModal
            open={searchOpen}
            onClose={() => setSearchOpen(false)}
            onSelectNote={(nextId, q) => handleSelectNote(nextId, q)}
            onOpenFindInNote={() => setFindOpen(true)}
          />
        </Suspense>
      )}

      {importMounted && (
        <Suspense fallback={null}>
          <ImportModal
            open={importOpen}
            onClose={() => setImportOpen(false)}
            onImport={handleImport}
          />
        </Suspense>
      )}

      <AnimatePresence>
        {selectionRect && resolvedCtx && (
          <SelectionBar
            rect={selectionRect}
            suggestion={resolvedCtx.suggestion}
            highlightColor={highlightColor}
            onHighlightColorChange={setHighlightColor}
            onAcceptSuggestion={(suggestedText) => {
              setResolvedCtx({
                ...resolvedCtx,
                selectedText: suggestedText,
                shortTitle: generateShortTitle(suggestedText, resolvedCtx.heading).title,
                suggestion: null,
              })
            }}
            onRead={() => {
              setReadAloudText(resolvedCtx.selectedText)
              setSelectionRect(null)
            }}
            onRecall={() => {
              const anchor = capturePendingAnchor()
              setRecallCtx(resolvedCtx)
              setRecallAnchor(anchor)
              setRecallRevealed(false)
              setDoubtCtx(null)
              pendingRangeRef.current = null
              setSelectionRect(null)
              window.getSelection()?.removeAllRanges()
            }}
            onHighlight={(color) => void handleHighlightSelection(color)}
          />
        )}
      </AnimatePresence>

      <ReadAloudBar text={readAloudText} onClose={() => setReadAloudText(null)} />

      <AnimatePresence>
        {doubtCtx && activeNote && (
          <DoubtPopover
            context={doubtCtx}
            rawMd={activeNote.rawMd}
            noteTitle={activeNote.title}
            onJumpToHeading={handleJumpToHeading}
            onClose={() => setDoubtCtx(null)}
          />
        )}
      </AnimatePresence>

      <Suspense fallback={null}>
        <AnimatePresence>
          {recallCtx && activeNote && (
            <InlineRecallCard
              context={recallCtx}
              onLogged={async (entry) => {
                setRecallRevealed(true)
                await dbClient.addRecallLog({
                  noteId: activeNote.id,
                  exactText: entry.exactText,
                  heading: entry.heading,
                  inputMode: entry.inputMode,
                  confidence: entry.confidence,
                  score: entry.score,
                  isHighConfidenceError: entry.isHighConfidenceError,
                  nextReviewAt: entry.nextReviewAt,
                })
                setRecallCount((c) => c + 1)
                if (entry.saveMiss) {
                  const missed = await dbClient.addStudyItem({
                    noteId: activeNote.id,
                    type: 'recall_miss',
                    title: recallCtx.shortTitle,
                    exactText: entry.exactText,
                    heading: entry.heading,
                    noteContent: entry.feedback,
                  })
                  setStudyItems((prev) => [missed, ...prev])
                }
              }}
              onRetry={() => setRecallRevealed(false)}
              onClose={() => {
                setRecallCtx(null)
                setRecallAnchor(null)
                setRecallRevealed(false)
              }}
            />
          )}
        </AnimatePresence>
      </Suspense>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-4 z-50 rounded-md border border-border-strong bg-elevated px-3 py-2 text-xs text-text-primary shadow-xl"
        >
          {toast}
        </div>
      )}
      </div>
    </MotionConfig>
  )
}
