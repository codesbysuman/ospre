import * as textPosition from 'dom-anchor-text-position'
import * as textQuote from 'dom-anchor-text-quote'
import type { HighlightRecord } from '~/core/storage/types'

export interface HighlightAnchor {
  exactText: string
  startOffset: number
  endOffset: number
  prefix: string
  suffix: string
}

function normalizeWs(s: string): string {
  return s.replace(/\s+/g, ' ').trim()
}

/**
 * Captures a W3C Web Annotation anchor (both TextPosition and TextQuote)
 * directly from a live DOM Range inside `root`.
 *
 * IMPORTANT: Call this against the same canonical text content of `root`
 * (existing `<mark>` wrapper elements do not change character offsets).
 */
export function captureHighlightAnchor(root: HTMLElement, range: Range): HighlightAnchor | null {
  if (range.collapsed) return null
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) {
    return null
  }

  try {
    const pos = textPosition.fromRange(root, range)
    const quote = textQuote.fromRange(root, range)
    if (!quote.exact.trim() || pos.end <= pos.start) return null

    return {
      exactText: quote.exact,
      startOffset: pos.start,
      endOffset: pos.end,
      prefix: quote.prefix ?? '',
      suffix: quote.suffix ?? '',
    }
  } catch {
    return null
  }
}

/**
 * Resolves a stored HighlightRecord back to an exact DOM Range inside `root`.
 * 1. Tries exact TextPosition offset (fast, immune to duplicate words/headings).
 * 2. Falls back to W3C TextQuote with diff-match-patch fuzzy anchoring (survives edits).
 */
export function resolveHighlightRange(root: HTMLElement, hl: HighlightRecord): Range | null {
  const exactNorm = normalizeWs(hl.exactText).toLowerCase()
  if (!exactNorm) return null

  // 1. Exact TextPosition match (preferred — 100% unambiguous)
  if (
    typeof hl.startOffset === 'number' &&
    typeof hl.endOffset === 'number' &&
    hl.endOffset > hl.startOffset
  ) {
    try {
      const range = textPosition.toRange(root, {
        start: hl.startOffset,
        end: hl.endOffset,
      })
      if (range && normalizeWs(range.toString()).toLowerCase() === exactNorm) {
        return range
      }
    } catch {
      // Fall through to TextQuote selector
    }
  }

  // 2. W3C TextQuote match with optional prefix/suffix and position hint
  try {
    const range = textQuote.toRange(
      root,
      {
        exact: hl.exactText,
        prefix: hl.prefix,
        suffix: hl.suffix,
      },
      typeof hl.startOffset === 'number' ? { hint: hl.startOffset } : undefined,
    )
    if (range && !range.collapsed) return range
  } catch {
    // Ignore unmatchable anchor
  }

  return null
}

/**
 * Collects every TextNode slice intersecting `range` and wraps each in a
 * `<mark class="ospre-user-highlight">` in reverse DOM order so offsets stay valid
 * and inline elements (strong, em, a, buttons, headings, lists) are never corrupted.
 */
export function wrapRangeWithClass(
  range: Range,
  className: string,
  onMark?: (mark: HTMLElement) => void,
): HTMLElement[] {
  if (range.collapsed) return []

  const root = range.commonAncestorContainer
  const slices: Array<{ node: Text; start: number; end: number }> = []

  if (root.nodeType === Node.TEXT_NODE) {
    const textNode = root as Text
    const start = Math.max(0, range.startOffset)
    const end = Math.min(textNode.length, range.endOffset)
    if (end > start) slices.push({ node: textNode, start, end })
  } else {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!range.intersectsNode(node)) return NodeFilter.FILTER_REJECT
        const parent = node.parentElement
        if (parent?.closest('.ospre-mermaid, script, style')) {
          return NodeFilter.FILTER_REJECT
        }
        return NodeFilter.FILTER_ACCEPT
      },
    })

    let node: Node | null
    while ((node = walker.nextNode())) {
      const textNode = node as Text
      const len = textNode.length
      if (len === 0) continue

      const start = textNode === range.startContainer ? range.startOffset : 0
      const end = textNode === range.endContainer ? range.endOffset : len

      if (end > start && textNode.textContent?.slice(start, end).trim()) {
        slices.push({ node: textNode, start, end })
      }
    }
  }

  const created: HTMLElement[] = []
  for (let i = slices.length - 1; i >= 0; i--) {
    const { node, start, end } = slices[i]
    if (!node.parentNode || end <= start || end > node.length) continue

    const subRange = document.createRange()
    subRange.setStart(node, start)
    subRange.setEnd(node, end)

    const mark = document.createElement('mark')
    mark.className = className
    onMark?.(mark)

    subRange.surroundContents(mark)
    created.push(mark)
  }

  return created.reverse()
}

export function wrapRangeWithHighlight(range: Range, hl: HighlightRecord): HTMLElement[] {
  return wrapRangeWithClass(range, 'ospre-user-highlight', (mark) => {
    mark.dataset.highlightId = hl.id
    mark.style.backgroundColor = `${hl.color}38`
    mark.style.borderBottom = `2px solid ${hl.color}`
    mark.style.color = 'var(--text-primary)'
    mark.style.borderRadius = '0.18rem'
    mark.style.padding = '0 0.04em'
  })
}
