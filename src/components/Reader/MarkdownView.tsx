import { useEffect, useRef } from 'react'
import type { FrontmatterDoubt } from '~/core/markdown/frontmatter'
import type { HighlightRecord } from '~/core/storage/types'

export interface CustomSelectionPayload {
  text: string
  rect: { top: number; bottom: number; left: number; width: number }
  blockText: string
  startOffset: number
  endOffset: number
  boldTerms: string[]
}

interface MarkdownViewProps {
  html: string
  focusMode: boolean
  activeSearchQuery: string
  activeMatchIndex: number
  blurredRecallText?: string | null
  highlights: HighlightRecord[]
  frontmatterDoubts: FrontmatterDoubt[]
  onMatchCountChange: (count: number) => void
  onPointerUp: () => void
  onCustomSelection?: (payload: CustomSelectionPayload | null) => void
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

/**
 * Cross-node highlighter: matches phrases even when they span across <strong>,
 * <em>, <code>, <a>, or clickable doubt-term <button> elements.
 */
function wrapCrossNodeHighlight(root: HTMLElement, hl: HighlightRecord): void {
  const q = hl.exactText.replace(/\s+/g, ' ').trim()
  if (!q) return
  const lowerQ = q.toLowerCase()

  const blocks = root.querySelectorAll('p, li, blockquote, td, th, h1, h2, h3, h4')
  for (const block of blocks) {
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT)
    const segments: Array<{ node: Text; start: number; end: number }> = []
    let full = ''
    let node: Node | null

    while ((node = walker.nextNode())) {
      const text = node.textContent ?? ''
      if (!text) continue
      segments.push({ node: node as Text, start: full.length, end: full.length + text.length })
      full += text
    }

    const lowerFull = full.toLowerCase()
    const matchIdx = lowerFull.indexOf(lowerQ)
    if (matchIdx === -1) continue

    const matchEnd = matchIdx + q.length
    // Wrap intersecting slices in reverse order so earlier offsets stay valid
    const overlapping = segments.filter((s) => s.end > matchIdx && s.start < matchEnd).reverse()

    for (const seg of overlapping) {
      const localStart = Math.max(0, matchIdx - seg.start)
      const localEnd = Math.min(seg.node.length, matchEnd - seg.start)
      if (localEnd <= localStart) continue

      const range = document.createRange()
      range.setStart(seg.node, localStart)
      range.setEnd(seg.node, localEnd)

      const mark = document.createElement('mark')
      mark.className = 'ospre-user-highlight'
      mark.dataset.highlightId = hl.id
      mark.style.backgroundColor = `${hl.color}38`
      mark.style.borderBottom = `2px solid ${hl.color}`
      mark.style.color = 'var(--text-primary)'
      mark.style.borderRadius = '0.18rem'
      mark.style.padding = '0 0.08em'

      try {
        range.surroundContents(mark)
      } catch {
        // Fallback if a slice couldn't be surrounded cleanly
        const frag = range.extractContents()
        mark.appendChild(frag)
        range.insertNode(mark)
      }
    }
  }
}

export function MarkdownView({
  html,
  focusMode,
  activeSearchQuery,
  activeMatchIndex,
  blurredRecallText,
  highlights,
  frontmatterDoubts,
  onMatchCountChange,
  onPointerUp,
  onCustomSelection,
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

    // 2. User highlights across any inline elements (including bold, code, doubt terms)
    for (const hl of highlights) {
      wrapCrossNodeHighlight(el, hl)
    }

    // 2b. Blur active recall text in place while the recall modal is open
    if (blurredRecallText && blurredRecallText.trim()) {
      wrapTextMatches(el, blurredRecallText, 'mark', 'ospre-recall-mask')
    }

    // 3. Find-in-note highlights
    const searchMarks = wrapTextMatches(el, activeSearchQuery, 'mark', 'ospre-search-hit')
    marksRef.current = searchMarks
    onMatchCountChange(searchMarks.length)

    // 4. Lazy-load Mermaid only when diagrams exist in the note
    const mermaidNodes = Array.from(el.querySelectorAll('.ospre-mermaid')) as HTMLElement[]
    if (mermaidNodes.length > 0) {
      let cancelled = false
      import('mermaid').then(async ({ default: mermaid }) => {
        if (cancelled) return
        mermaid.initialize({
          startOnLoad: false,
          theme: 'dark',
          securityLevel: 'strict',
        })
        for (let i = 0; i < mermaidNodes.length; i++) {
          const node = mermaidNodes[i]
          const code = node.dataset.mermaid
          if (!code) continue
          try {
            const { svg } = await mermaid.render(`ospre-mmd-${Date.now()}-${i}`, code)
            if (!cancelled) node.innerHTML = svg
          } catch {
            // Keep raw code fallback if diagram syntax is invalid
          }
        }
      })
      return () => {
        cancelled = true
      }
    }
  }, [html, activeSearchQuery, blurredRecallText, highlights, frontmatterDoubts, articleRef, onMatchCountChange])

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

  const getWordAtPoint = (clientX: number, clientY: number) => {
    const doc = document as Document & {
      caretRangeFromPoint?: (x: number, y: number) => Range | null
      caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null
    }
    let node: Node | null = null
    let offset = 0
    if (doc.caretRangeFromPoint) {
      const r = doc.caretRangeFromPoint(clientX, clientY)
      if (r) {
        node = r.startContainer
        offset = r.startOffset
      }
    } else if (doc.caretPositionFromPoint) {
      const p = doc.caretPositionFromPoint(clientX, clientY)
      if (p) {
        node = p.offsetNode
        offset = p.offset
      }
    }
    if (!node || node.nodeType !== Node.TEXT_NODE) return null
    const text = node.textContent ?? ''
    if (!text.trim()) return null

    let start = Math.max(0, Math.min(offset, text.length))
    let end = start
    while (start > 0 && /\S/.test(text[start - 1])) start--
    while (end < text.length && /\S/.test(text[end])) end++
    const word = text.slice(start, end).trim()
    if (!word) return null

    const range = document.createRange()
    range.setStart(node, start)
    range.setEnd(node, end)
    const rect = range.getBoundingClientRect()
    const container =
      (node.parentElement)?.closest('p, li, blockquote, td, h1, h2, h3') ?? articleRef.current
    const blockText = container?.textContent ?? word
    const boldTerms = Array.from(container?.querySelectorAll('strong') ?? [])
      .map((el) => el.textContent?.trim() ?? '')
      .filter(Boolean)

    return {
      text: word,
      rect: { top: rect.top, bottom: rect.bottom, left: rect.left, width: rect.width },
      blockText,
      startOffset: Math.max(0, blockText.indexOf(word)),
      endOffset: Math.max(0, blockText.indexOf(word)) + word.length,
      boldTerms,
    }
  }

  const handleContextMenu = (e: React.MouseEvent<HTMLElement>) => {
    if (!window.matchMedia('(pointer: coarse)').matches) return
    e.preventDefault()
    if (onCustomSelection) {
      const hit = getWordAtPoint(e.clientX, e.clientY)
      if (hit) {
        onCustomSelection(hit)
        return
      }
    }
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
