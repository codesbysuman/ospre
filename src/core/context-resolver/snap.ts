export interface SnappedSelection {
  text: string
  startOffset: number
  endOffset: number
  wasSnapped: boolean
}

function isWordChar(ch: string | undefined): boolean {
  if (!ch) return false
  return /[a-zA-Z0-9'-]/.test(ch)
}

/**
 * Snaps raw character offsets inside a block of text to clean whole-word boundaries
 * so mid-word or single-character selections expand gracefully without crashing.
 */
export function snapOffsetsToWords(
  blockText: string,
  rawStart: number,
  rawEnd: number,
): SnappedSelection {
  if (!blockText || blockText.length === 0) {
    return { text: '', startOffset: 0, endOffset: 0, wasSnapped: false }
  }

  const len = blockText.length
  let start = Math.max(0, Math.min(len, Math.min(rawStart, rawEnd)))
  let end = Math.max(0, Math.min(len, Math.max(rawStart, rawEnd)))

  if (start === end) {
    if (start < len && isWordChar(blockText[start])) {
      end = start + 1
    } else if (start > 0 && isWordChar(blockText[start - 1])) {
      start = start - 1
    }
  }

  // Trim leading/trailing whitespace inside selection first
  while (start < end && /\s/.test(blockText[start])) start++
  while (end > start && /\s/.test(blockText[end - 1])) end--

  const originalStart = start
  const originalEnd = end

  // Expand left to word boundary
  while (start > 0 && isWordChar(blockText[start - 1]) && isWordChar(blockText[start])) {
    start--
  }

  // Expand right to word boundary
  while (end < len && isWordChar(blockText[end - 1]) && isWordChar(blockText[end])) {
    end++
  }

  const text = blockText.slice(start, end).trim()
  return {
    text,
    startOffset: start,
    endOffset: end,
    wasSnapped: start !== originalStart || end !== originalEnd,
  }
}

export function extractLocalSentenceWindow(
  blockText: string,
  startOffset: number,
  endOffset: number,
): { enclosingSentence: string; prevSentence: string; nextSentence: string } {
  if (!blockText.trim()) {
    return { enclosingSentence: '', prevSentence: '', nextSentence: '' }
  }

  const boundaries: Array<{ start: number; end: number; text: string }> = []
  const sentenceRe = /[^.!?\n]+[.!?\n]*/g
  let match: RegExpExecArray | null
  while ((match = sentenceRe.exec(blockText)) !== null) {
    const raw = match[0]
    const trimmed = raw.trim()
    if (!trimmed) continue
    const leadingSpaces = raw.length - raw.trimStart().length
    const s = match.index + leadingSpaces
    boundaries.push({
      start: s,
      end: s + trimmed.length,
      text: trimmed,
    })
  }

  if (boundaries.length === 0) {
    return { enclosingSentence: blockText.trim(), prevSentence: '', nextSentence: '' }
  }

  let enclosingIdx = boundaries.findIndex((b) => startOffset >= b.start && startOffset <= b.end)
  if (enclosingIdx === -1) {
    enclosingIdx = boundaries.findIndex((b) => endOffset >= b.start && startOffset <= b.end)
  }
  if (enclosingIdx === -1) enclosingIdx = 0

  return {
    enclosingSentence: boundaries[enclosingIdx].text,
    prevSentence: enclosingIdx > 0 ? boundaries[enclosingIdx - 1].text : '',
    nextSentence: enclosingIdx < boundaries.length - 1 ? boundaries[enclosingIdx + 1].text : '',
  }
}
