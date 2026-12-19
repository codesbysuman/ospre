import { extractLocalSentenceWindow, snapOffsetsToWords } from './snap'
import { generateShortTitle } from './short-title'

export interface DidYouMeanSuggestion {
  suggestedText: string
  shortLabel: string
  reason: string
  confidence: number
}

export interface ResolvedContext {
  selectedText: string
  wasSnapped: boolean
  startOffset: number
  endOffset: number
  enclosingSentence: string
  neighborContext: string
  heading: string
  shortTitle: string
  suggestion: DidYouMeanSuggestion | null
}

export interface ResolveInput {
  blockText: string
  rawStart: number
  rawEnd: number
  heading?: string
  nearbyBoldTerms?: string[]
  /** Full note Markdown (optional) for smarter cross-section concept & acronym discovery */
  fullNoteBody?: string
  /** Optional external/embedding similarity scorer injected in V2 */
  similarityFn?: (a: string, b: string) => number
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'of', 'in', 'to', 'for', 'and', 'or', 'is', 'are', 'was',
  'were', 'be', 'been', 'by', 'on', 'at', 'with', 'as', 'it', 'this', 'that',
  'from', 'into', 'than', 'then', 'its', 'such', 'which', 'their', 'they',
  'these', 'those', 'have', 'has', 'had', 'not', 'but', 'can', 'will', 'only',
])

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^\w\s-]/g, ' ').replace(/\s+/g, ' ').trim()
}

function tokenize(text: string): string[] {
  return normalize(text)
    .split(' ')
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w))
}

function charBigrams(s: string): Set<string> {
  const clean = normalize(s).replace(/\s+/g, ' ')
  const set = new Set<string>()
  if (clean.length < 2) {
    if (clean) set.add(clean)
    return set
  }
  for (let i = 0; i < clean.length - 1; i++) {
    set.add(clean.slice(i, i + 2))
  }
  return set
}

function diceSimilarity(a: string, b: string): number {
  const ba = charBigrams(a)
  const bb = charBigrams(b)
  if (ba.size === 0 || bb.size === 0) return 0
  let overlap = 0
  for (const g of ba) if (bb.has(g)) overlap++
  return (2 * overlap) / (ba.size + bb.size)
}

function lexicalCosine(a: string, b: string): number {
  const ta = tokenize(a)
  const tb = tokenize(b)
  if (ta.length === 0 || tb.length === 0) return 0

  const freqA = new Map<string, number>()
  const freqB = new Map<string, number>()
  for (const w of ta) freqA.set(w, (freqA.get(w) ?? 0) + 1)
  for (const w of tb) freqB.set(w, (freqB.get(w) ?? 0) + 1)

  let dot = 0
  let normA = 0
  let normB = 0
  for (const [w, count] of freqA.entries()) {
    normA += count * count
    if (freqB.has(w)) dot += count * (freqB.get(w) ?? 0)
  }
  for (const count of freqB.values()) normB += count * count
  if (normA === 0 || normB === 0) return 0
  return dot / (Math.sqrt(normA) * Math.sqrt(normB))
}

function hybridConceptScore(selection: string, candidate: string): number {
  const s = normalize(selection)
  const c = normalize(candidate)
  if (!s || !c || s === c) return 0

  const lex = lexicalCosine(s, c)
  const dice = diceSimilarity(s, c)

  // Check whole-word containment (e.g. "synthase" -> "ATP synthase")
  const selTokens = tokenize(s)
  const candTokens = new Set(tokenize(c))
  const tokenHits = selTokens.filter((t) => candTokens.has(t)).length
  const containment = selTokens.length > 0 ? tokenHits / selTokens.length : 0

  // Check prefix/stem match (e.g. "mitochond" -> "mitochondria")
  const stemMatch = selTokens.some((t) =>
    Array.from(candTokens).some((ct) => ct.startsWith(t) && t.length >= 4),
  )

  let score = Math.max(lex, dice * 0.85)
  if (containment === 1) score = Math.max(score, 0.72 + Math.min(0.2, 0.1 / Math.max(1, candTokens.size - selTokens.length)))
  else if (containment > 0) score = Math.max(score, 0.55 + containment * 0.25)
  if (stemMatch) score = Math.max(score, 0.68)

  return Math.min(0.99, score)
}

interface Candidate {
  text: string
  reason: string
  priority: number
}

function extractDocumentConcepts(
  fullNoteBody: string,
  enclosingSentence: string,
  heading: string,
  nearbyBoldTerms: string[],
  selectedText: string,
): Candidate[] {
  const candidates: Candidate[] = []
  const seen = new Set<string>()
  const selNorm = normalize(selectedText)

  const push = (text: string, reason: string, priority: number) => {
    const clean = text.replace(/[`*_~]+/g, '').replace(/\s+/g, ' ').trim()
    const key = normalize(clean)
    if (!clean || !key || key === selNorm || seen.has(key)) return
    if (clean.length < 3 || clean.split(' ').length > 7) return
    seen.add(key)
    candidates.push({ text: clean, reason, priority })
  }

  // 1. Acronym + parenthetical expansion inside enclosing sentence or full note
  // Strip Markdown bold/italic/code markers so "**ATP** (adenosine triphosphate)" matches cleanly
  const corpus = `${enclosingSentence}\n${fullNoteBody}`.replace(/[*_`~]+/g, '')
  const acronymRe = /\b([A-Za-z][A-Za-z0-9+/-]{1,12})\s*\(([^()]{4,48})\)/g
  let match: RegExpExecArray | null
  while ((match = acronymRe.exec(corpus)) !== null) {
    const abbr = match[1].trim()
    const expanded = match[2].trim()
    const abbrNorm = normalize(abbr)
    const expNorm = normalize(expanded)
    if (selNorm === abbrNorm || expNorm.includes(selNorm) || abbrNorm.includes(selNorm)) {
      push(`${abbr} (${expanded})`, 'Acronym expansion defined in note', 3)
    }
  }

  // 2. Nearby bold terms in the same block (highest local relevance)
  for (const term of nearbyBoldTerms) {
    push(term, 'Key bold term in this section', 3)
  }

  // 3. Bold terms across the entire note (only if text actually relates)
  if (fullNoteBody) {
    const boldRe = /\*\*([^*]{3,48})\*\*/g
    while ((match = boldRe.exec(fullNoteBody)) !== null) {
      push(match[1], 'Defined bold concept in this note', 2)
    }
  }

  // 4. Section heading when it closely contains the selected concept
  if (heading && normalize(heading).includes(selNorm) && selNorm.length >= 3) {
    push(heading, 'Matches section heading', 2)
  }

  // 5. Known hyphenated/compound terms inside the enclosing sentence (e.g. "proton-motive force")
  const compoundRe = /\b([a-zA-Z]+-[a-zA-Z]+(?:\s+[a-zA-Z]+)?)\b/g
  while ((match = compoundRe.exec(enclosingSentence)) !== null) {
    if (normalize(match[1]).includes(selNorm) && selNorm.length >= 3) {
      push(match[1], 'Compound concept in this sentence', 2)
    }
  }

  return candidates
}

const SUGGESTION_THRESHOLD = 0.62

export function resolveSelectionContext(input: ResolveInput): ResolvedContext {
  const {
    blockText,
    rawStart,
    rawEnd,
    heading = '',
    nearbyBoldTerms = [],
    fullNoteBody = '',
    similarityFn,
  } = input

  const snapped = snapOffsetsToWords(blockText, rawStart, rawEnd)
  const window = extractLocalSentenceWindow(blockText, snapped.startOffset, snapped.endOffset)
  const neighborContext = [window.prevSentence, window.enclosingSentence, window.nextSentence]
    .filter(Boolean)
    .join(' ')

  const scoreFn = similarityFn ?? hybridConceptScore
  const candidates = extractDocumentConcepts(
    fullNoteBody,
    window.enclosingSentence,
    heading,
    nearbyBoldTerms,
    snapped.text,
  )

  let best: DidYouMeanSuggestion | null = null
  const selWordCount = snapped.text.split(/\s+/).filter(Boolean).length
  const selNorm = normalize(snapped.text)

  if (selNorm.length >= 2 && selWordCount <= 4 && !STOP_WORDS.has(selNorm)) {
    for (const candidate of candidates) {
      const rawScore = scoreFn(snapped.text, candidate.text)
      const priorityBoost = candidate.reason.startsWith('Acronym')
        ? 0.14
        : candidate.priority === 3
          ? 0.04
          : 0
      const adjusted = Math.min(0.99, rawScore + priorityBoost)
      if (adjusted >= SUGGESTION_THRESHOLD && (!best || adjusted > best.confidence)) {
        best = {
          suggestedText: candidate.text,
          shortLabel: generateShortTitle(candidate.text, heading).title,
          reason: candidate.reason,
          confidence: Number(adjusted.toFixed(2)),
        }
      }
    }
  }

  return {
    selectedText: snapped.text,
    wasSnapped: snapped.wasSnapped,
    startOffset: snapped.startOffset,
    endOffset: snapped.endOffset,
    enclosingSentence: window.enclosingSentence,
    neighborContext,
    heading,
    shortTitle: generateShortTitle(snapped.text, heading).title,
    suggestion: best,
  }
}
