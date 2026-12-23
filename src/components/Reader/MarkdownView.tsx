import { useEffect, useRef } from 'react'
import type { FrontmatterDoubt } from '~/core/markdown/frontmatter'
import {
  resolveHighlightRange,
  wrapRangeWithClass,
  wrapRangeWithHighlight,
  type HighlightAnchor,
} from '~/core/highlights/anchor'
import type { HighlightRecord } from '~/core/storage/types'

interface MarkdownViewProps {
  html: string
  focusMode: boolean
  activeSearchQuery: string
  activeMatchIndex: number
  blurredRecallText?: string | null
  blurredRecallAnchor?: HighlightAnchor | null
  highlights: HighlightRecord[]
  frontmatterDoubts: FrontmatterDoubt[]
  onMatchCountChange: (count: number) => void
  onPointerUp: () => void
  onClickDoubtTerm: (doubt: FrontmatterDoubt, enclosingSentence: string) => void
  onDragStartText: (text: string) => void
  onDragEndText: () => void
  articleRef: React.RefObject<HTMLElement | null>
}

function unwrapElements(root: HTMLElement, selector: string): void {
  const els = root.querySelectorAll(selector)
  els.forEach((el) => {
    const parent = el.parentNode
    if (!parent) return
    parent.replaceChild(document.createTextNode(el.textContent ?? ''), el)
    parent.normalize()
  })
}

/**
 * Wraps matches inside single text nodes (used for doubt term buttons and search).
 */
function wrapTextMatches(
  root: HTMLElement,
  query: string,
  tagName: 'mark' | 'button',
  className: string,
  style?: Partial<CSSStyleDeclaration>,
  dataset?: Record<string, string>,
  extraAttrs?: Record<string, string>,
): HTMLElement[] {
  const q = query.trim()
  if (!q) return []

  const lowerQ = q.toLowerCase()
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const textNodes: Text[] = []
  let node: Node | null
  while ((node = walker.nextNode())) {
    const parentEl = node.parentElement
    if (tagName === 'button' && parentEl?.closest('button.ospre-doubt-term, code, pre')) continue
    if (node.textContent && node.textContent.toLowerCase().includes(lowerQ)) {
      textNodes.push(node as Text)
    }
  }

  const created: HTMLElement[] = []
  for (const textNode of textNodes) {
    const content = textNode.textContent ?? ''
    const lower = content.toLowerCase()
    const frag = document.createDocumentFragment()
    let cursor = 0
    let idx = lower.indexOf(lowerQ, cursor)

    while (idx !== -1) {
      if (idx > cursor) frag.appendChild(document.createTextNode(content.slice(cursor, idx)))
      const el = document.createElement(tagName)
      el.className = className
      el.textContent = content.slice(idx, idx + q.length)
      if (tagName === 'button') el.setAttribute('type', 'button')
      if (style) Object.assign(el.style, style)
      if (dataset) {
        for (const [k, v] of Object.entries(dataset)) el.dataset[k] = v
      }
      if (extraAttrs) {
        for (const [k, v] of Object.entries(extraAttrs)) el.setAttribute(k, v)
      }
      frag.appendChild(el)
      created.push(el)
      cursor = idx + q.length
      idx = lower.indexOf(lowerQ, cursor)
    }
    if (cursor < content.length) frag.appendChild(document.createTextNode(content.slice(cursor)))
    textNode.parentNode?.replaceChild(frag, textNode)
  }

  return created
}

// W3C Web Annotation anchoring now lives in ~/core/highlights/anchor.ts

export function MarkdownView({
  html,
  focusMode,
  activeSearchQuery,
  activeMatchIndex,
  blurredRecallText,
  blurredRecallAnchor,
  highlights,
  frontmatterDoubts,
  onMatchCountChange,
  onPointerUp,
  onClickDoubtTerm,
  onDragStartText,
  onDragEndText,
  articleRef,
}: MarkdownViewProps) {
  const marksRef = useRef<HTMLElement[]>([])

  // Apply clickable frontmatter doubt terms, user highlights, and search hits without mutating raw Markdown
  useEffect(() => {
    const el = articleRef.current
    if (!el) return

    unwrapElements(el, 'mark.ospre-search-hit')
    unwrapElements(el, 'mark.ospre-recall-mask')
    unwrapElements(el, 'mark.ospre-user-highlight')
    unwrapElements(el, 'button.ospre-doubt-term')

    // 1. Clickable frontmatter doubt terms first (longest phrases first)
    const sortedDoubts = [...frontmatterDoubts].sort((a, b) => b.term.length - a.term.length)
    for (const doubt of sortedDoubts) {
      wrapTextMatches(
        el,
        doubt.term,
        'button',
        'ospre-doubt-term',
        undefined,
        { doubtTerm: doubt.term },
        { title: `View doubt note for “${doubt.term}”` },
      )
    }

    // 2. Resolve & apply all user highlights using W3C TextPosition/TextQuote anchors
    // (oldest-first so DOM text-node positions stay deterministic; overlaps are safe)
    const orderedHighlights = [...highlights].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    for (const hl of orderedHighlights) {
      const range = resolveHighlightRange(el, hl)
      if (range) wrapRangeWithHighlight(range, hl)
    }

    // 2b. Blur active recall text in place using W3C Range anchoring (works across bold/links/multi-line)
    if (blurredRecallAnchor) {
      const range = resolveHighlightRange(el, {
        id: 'recall-mask',
        noteId: '',
        exactText: blurredRecallAnchor.exactText,
        heading: '',
        color: '',
        startOffset: blurredRecallAnchor.startOffset,
        endOffset: blurredRecallAnchor.endOffset,
        prefix: blurredRecallAnchor.prefix,
        suffix: blurredRecallAnchor.suffix,
        createdAt: '',
      })
      if (range) wrapRangeWithClass(range, 'ospre-recall-mask')
    } else if (blurredRecallText && blurredRecallText.trim()) {
      wrapTextMatches(el, blurredRecallText, 'mark', 'ospre-recall-mask')
    }

    // 3. Find-in-note highlights
    const searchMarks = wrapTextMatches(el, activeSearchQuery, 'mark', 'ospre-search-hit')
    marksRef.current = searchMarks
    onMatchCountChange(searchMarks.length)
  }, [html, activeSearchQuery, blurredRecallText, blurredRecallAnchor, highlights, frontmatterDoubts, articleRef, onMatchCountChange])

  // 4. Lazy-load Mermaid only when the rendered HTML changes (never on search/highlight/recall updates)
  useEffect(() => {
    const el = articleRef.current
    if (!el) return
    const mermaidNodes = Array.from(
      el.querySelectorAll('.ospre-mermaid:not([data-mermaid-rendered="true"])'),
    ) as HTMLElement[]
    if (mermaidNodes.length === 0) return

    let cancelled = false
    import('mermaid')
      .then(async ({ default: mermaid }) => {
        if (cancelled) return
        mermaid.initialize({
          startOnLoad: false,
          theme: 'base',
          themeVariables: {
            background: '#21252b',
            primaryColor: '#2b303a',
            primaryTextColor: '#d6dbe2',
            primaryBorderColor: '#3e4654',
            lineColor: '#7eb2cc',
            secondaryColor: '#282d35',
            tertiaryColor: '#1a1d21',
            fontFamily: '"Instrument Sans", system-ui, sans-serif',
          },
          securityLevel: 'strict',
        })
        for (let i = 0; i < mermaidNodes.length; i++) {
          if (cancelled) return
          const node = mermaidNodes[i]
          const code = (node.dataset.mermaid || node.querySelector('code')?.textContent || '').trim()
          if (!code) continue
          try {
            const { svg } = await mermaid.render(`ospre-mmd-${Date.now()}-${i}`, code)
            if (!cancelled) {
              node.innerHTML = svg
              node.dataset.mermaidRendered = 'true'
            }
          } catch (err) {
            console.warn('[ospre] Mermaid render failed:', err)
          }
        }
      })
      .catch((err) => {
        console.warn('[ospre] Failed to load Mermaid:', err)
      })
    return () => {
      cancelled = true
    }
  }, [html, articleRef])

  // Move active search highlight & scroll into view
  useEffect(() => {
    const marks = marksRef.current
    marks.forEach((m, i) => {
      m.classList.toggle('ospre-search-hit-active', i === activeMatchIndex)
    })
    const active = marks[activeMatchIndex]
    if (active) active.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [activeMatchIndex, activeSearchQuery])

  // Focus/Dim mode tracking
  useEffect(() => {
    const el = articleRef.current
    if (!el || !focusMode) return
    const handleEnter = (e: Event) => {
      const target = (e.target as HTMLElement)?.closest('.ospre-prose > *')
      if (!target) return
      el.querySelectorAll('.ospre-focus-active').forEach((n) => n.classList.remove('ospre-focus-active'))
      target.classList.add('ospre-focus-active')
    }
    el.addEventListener('pointerover', handleEnter)
    return () => {
      el.removeEventListener('pointerover', handleEnter)
      el.querySelectorAll('.ospre-focus-active').forEach((n) => n.classList.remove('ospre-focus-active'))
    }
  }, [focusMode, articleRef])

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement

    // Interactive MCQ option click
    const mcqOpt = target.closest('button[data-mcq-opt]') as HTMLElement | null
    if (mcqOpt) {
      const widget = mcqOpt.closest('.ospre-study-widget')
      if (!widget) return
      const chosen = mcqOpt.dataset.mcqOpt
      const answer = mcqOpt.dataset.answer
      widget.querySelectorAll('button[data-mcq-opt]').forEach((b) => {
        const el = b as HTMLElement
        const key = el.dataset.mcqOpt
        el.style.borderColor =
          key === answer
            ? 'var(--hl-recall-sure)'
            : key === chosen
              ? 'var(--hl-recall-miss)'
              : 'var(--border-subtle)'
      })
      widget.querySelector('.ospre-mcq-exp')?.classList.remove('hidden')
      return
    }

    // Interactive True/False option click
    const tfOpt = target.closest('button[data-tf-opt]') as HTMLElement | null
    if (tfOpt) {
      const widget = tfOpt.closest('.ospre-study-widget')
      if (!widget) return
      const chosen = tfOpt.dataset.tfOpt
      const answer = tfOpt.dataset.answer
      widget.querySelectorAll('button[data-tf-opt]').forEach((b) => {
        const el = b as HTMLElement
        const key = el.dataset.tfOpt
        el.style.borderColor =
          key === answer
            ? 'var(--hl-recall-sure)'
            : key === chosen
              ? 'var(--hl-recall-miss)'
              : 'var(--border-subtle)'
      })
      widget.querySelector('.ospre-tf-exp')?.classList.remove('hidden')
      return
    }

    // Interactive Flashcard / Q&A toggle
    const fcBtn = target.closest('button[data-fc-toggle], button[data-qna-toggle]') as HTMLElement | null
    if (fcBtn) {
      const widget = fcBtn.closest('.ospre-study-widget')
      widget?.querySelector('.ospre-fc-back, .ospre-qna-ans')?.classList.toggle('hidden')
      return
    }

    const btn = target.closest('button.ospre-doubt-term') as HTMLElement | null
    if (!btn) return
    const term = btn.dataset.doubtTerm
    if (!term) return
    const doubt = frontmatterDoubts.find((d) => d.term === term)
    if (!doubt) return
    const blockText = btn.closest('p, li, blockquote, td')?.textContent?.trim() ?? term
    onClickDoubtTerm(doubt, blockText)
  }

  const handleContextMenu = () => {
    if (!window.matchMedia('(pointer: coarse)').matches) return
    onPointerUp()
  }

  const handleDragStart = (e: React.DragEvent<HTMLElement>) => {
    const selected = window.getSelection()?.toString().trim() ?? ''
    if (!selected) return
    e.dataTransfer.setData('text/plain', selected)
    e.dataTransfer.effectAllowed = 'copy'
    onDragStartText(selected)
  }

  return (
    <article
      ref={articleRef}
      tabIndex={-1}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      onPointerUp={onPointerUp}
      onKeyUp={onPointerUp}
      onDragStart={handleDragStart}
      onDragEnd={onDragEndText}
      className={`ospre-prose mx-auto w-full ${focusMode ? 'focus-mode' : ''}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
