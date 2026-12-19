import { parseFrontmatter, type FrontmatterDoubt } from '~/core/markdown/frontmatter'
import { slugifyHeading } from '~/core/markdown/outline'

export interface DoubtAnswerMatch {
  sentence: string
  heading: string
  headingId: string
  kind: 'definition' | 'contrast' | 'bold-concept' | 'context'
  relevance: number
}

export interface SmartDoubtAnalysis {
  term: string
  frontmatterMatch: FrontmatterDoubt | null
  directAnswer: DoubtAnswerMatch | null
  relatedAnswers: DoubtAnswerMatch[]
  relatedBoldTerms: string[]
  elaborativePrompt: string
  hasHiddenAnswerInNote: boolean
}

export function matchFrontmatterDoubt(
  doubts: FrontmatterDoubt[],
  selectedText: string,
): FrontmatterDoubt | null {
  const q = selectedText.toLowerCase().trim()
  if (!q || doubts.length === 0) return null

  // 1. Exact case-insensitive match
  const exact = doubts.find((d) => d.term.toLowerCase().trim() === q)
  if (exact) return exact

  // 2. Containment (either selection contains term or term contains selection)
  const contained = doubts.find((d) => {
    const t = d.term.toLowerCase().trim()
    return q.includes(t) || (q.length >= 3 && t.includes(q))
  })
  if (contained) return contained

  // 3. Token overlap for multi-word selections
  const qTokens = new Set(keywordsOf(q))
  if (qTokens.size === 0) return null
  let best: { doubt: FrontmatterDoubt; score: number } | null = null
  for (const doubt of doubts) {
    const tTokens = keywordsOf(doubt.term)
    if (tTokens.length === 0) continue
    const hits = tTokens.filter((t) => qTokens.has(t)).length
    const score = hits / tTokens.length
    if (score >= 0.5 && (!best || score > best.score)) {
      best = { doubt, score }
    }
  }
  return best?.doubt ?? null
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'of', 'in', 'to', 'for', 'and', 'or', 'is', 'are', 'was',
  'were', 'be', 'been', 'by', 'on', 'at', 'with', 'as', 'it', 'this', 'that',
  'from', 'into', 'than', 'then', 'its', 'such', 'which', 'what', 'why', 'how',
  'does', 'do', 'did', 'work', 'mean', 'about', 'there', 'here',
])

const DEF_VERBS_RE = /\b(is|are|refers to|means|converts?|produces?|creates?|drives?|allows?|contains?|folds?|serves as|requires?|stabiliz|regulat|transfers?|oxidiz|reduces?|pumps?)\b/i
const CONTRAST_RE = /\b(unlike|by contrast|however|whereas|instead|without|rather than|not passive)\b/i

function cleanMarkdown(text: string): string {
  return text
    .replace(/[`*_~>]+/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

function keywordsOf(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
}

interface IndexedSentence {
  text: string
  heading: string
  headingId: string
  boldTerms: string[]
}

function indexNoteSentences(rawMd: string): IndexedSentence[] {
  const { body } = parseFrontmatter(rawMd)
  const lines = body.split(/\r?\n/)
  const out: IndexedSentence[] = []

  let currentHeading = 'Overview'
  let currentHeadingId = 'overview'
  let inFence = false

  for (const rawLine of lines) {
    if (/^\s*(```|~~~)/.test(rawLine)) {
      inFence = !inFence
      continue
    }
    if (inFence) continue

    const trimmed = rawLine.trim()
    if (!trimmed) continue

    const hm = trimmed.match(/^(#{1,3})\s+(.+?)\s*#*\s*$/)
    if (hm) {
      currentHeading = cleanMarkdown(hm[2])
      currentHeadingId = slugifyHeading(currentHeading)
      continue
    }

    // Skip markdown table separator rows
    if (/^\|[\s:|-]+\|$/.test(trimmed)) continue

    const boldTerms = Array.from(trimmed.matchAll(/\*\*([^*]{2,48})\*\*/g)).map((m) =>
      cleanMarkdown(m[1]),
    )

    // Split paragraph into sentences
    const cleaned = cleanMarkdown(trimmed.replace(/^[-*]\s+/, '').replace(/^\|/, '').replace(/\|$/g, ''))
    const parts = cleaned.split(/(?<=[.!?])\s+/).filter((p) => p.trim().length > 15)

    for (const part of parts) {
      out.push({
        text: part.trim(),
        heading: currentHeading,
        headingId: currentHeadingId,
        boldTerms,
      })
    }
  }

  return out
}

function buildTailoredPrompt(
  term: string,
  heading: string,
  directSentence?: string,
): string {
  if (directSentence && CONTRAST_RE.test(directSentence)) {
    return `This note contrasts “${term}” with an alternative. Explain in one line what makes ${term} different.`
  }
  if (directSentence && /\b(without|halts?|ceases?|stops?|breaks?)\b/i.test(directSentence)) {
    return `What chain reaction stops or changes if “${term}” is absent in ${heading}?`
  }
  if (directSentence && /\b(drives?|creates?|produces?|converts?|transfers?)\b/i.test(directSentence)) {
    return `Trace the cause → effect step: what triggers “${term}”, and what output does it produce?`
  }
  return `In your own words, how does “${term}” support the main idea under “${heading}”?`
}

export function analyzeDoubtInNote(
  rawMd: string,
  selectedText: string,
  enclosingSentence: string,
  currentHeading: string,
  customQuestion?: string,
): SmartDoubtAnalysis {
  const { frontmatter } = parseFrontmatter(rawMd)
  const frontmatterMatch = matchFrontmatterDoubt(frontmatter.doubts, selectedText)
  const sentences = indexNoteSentences(rawMd)
  const queryText = customQuestion?.trim() ? `${customQuestion} ${selectedText}` : selectedText
  const queryKeys = keywordsOf(queryText)
  const selLower = selectedText.toLowerCase().trim()
  const encLower = enclosingSentence.toLowerCase().trim()

  const scored: DoubtAnswerMatch[] = []

  for (const s of sentences) {
    const lower = s.text.toLowerCase()
    const isSameSentence = encLower && lower === encLower
    const exactHit = selLower.length >= 2 && lower.includes(selLower)

    let score = 0
    for (const key of queryKeys) {
      if (lower.includes(key)) score += key.length >= 5 ? 2.2 : 1.5
    }
    if (exactHit) score += 2.5
    if (s.boldTerms.some((bt) => bt.toLowerCase().includes(selLower))) score += 2
    if (DEF_VERBS_RE.test(s.text)) score += 1.4
    if (CONTRAST_RE.test(s.text)) score += 1.1
    // Slight preference for answers outside the exact sentence you highlighted
    if (isSameSentence && !customQuestion) score -= 0.4

    if (score < 2.2) continue

    const kind: DoubtAnswerMatch['kind'] = CONTRAST_RE.test(s.text)
      ? 'contrast'
      : s.boldTerms.some((bt) => bt.toLowerCase().includes(selLower)) && DEF_VERBS_RE.test(s.text)
        ? 'definition'
        : s.boldTerms.length > 0
          ? 'bold-concept'
          : 'context'

    scored.push({
      sentence: s.text,
      heading: s.heading,
      headingId: s.headingId,
      kind,
      relevance: Number(score.toFixed(2)),
    })
  }

  scored.sort((a, b) => b.relevance - a.relevance)

  const unique: DoubtAnswerMatch[] = []
  const seenText = new Set<string>()
  for (const m of scored) {
    const k = m.sentence.slice(0, 60).toLowerCase()
    if (seenText.has(k)) continue
    seenText.add(k)
    unique.push(m)
  }

  const directAnswer = unique[0] ?? null
  const relatedAnswers = unique.slice(1, 4)

  const relatedBold = new Set<string>()
  for (const s of sentences) {
    if (s.text.toLowerCase().includes(selLower) || s.heading === currentHeading) {
      for (const bt of s.boldTerms) {
        if (bt.toLowerCase() !== selLower && bt.length <= 36) relatedBold.add(bt)
      }
    }
  }

  return {
    term: selectedText,
    frontmatterMatch,
    directAnswer,
    relatedAnswers,
    relatedBoldTerms: Array.from(relatedBold).slice(0, 5),
    elaborativePrompt: buildTailoredPrompt(selectedText, currentHeading || 'this note', directAnswer?.sentence),
    hasHiddenAnswerInNote: frontmatterMatch !== null || directAnswer !== null,
  }
}
