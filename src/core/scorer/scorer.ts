export type ConfidenceLevel = 'guessing' | 'shaky' | 'sure'

export interface ScoreResult {
  score: number // 0..100 integer
  verdict: 'sure' | 'partial' | 'miss'
  matched: string[]
  missing: string[]
  feedback: string
  isHighConfidenceError: boolean
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'of', 'in', 'to', 'for', 'and', 'or', 'is', 'are', 'was',
  'were', 'be', 'been', 'by', 'on', 'at', 'with', 'as', 'it', 'this', 'that',
  'from', 'into', 'than', 'then', 'its', 'such', 'which', 'their', 'they',
])

function extractKeywords(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
  return Array.from(new Set(words))
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (a.length === 0) return b.length
  if (b.length === 0) return a.length

  const row = new Array<number>(b.length + 1)
  for (let j = 0; j <= b.length; j++) row[j] = j

  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const temp = row[j]
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + cost)
      prev = temp
    }
  }
  return row[b.length]
}

function fuzzyMatches(target: string, attemptWords: string[]): boolean {
  if (attemptWords.includes(target)) return true
  const maxDist = target.length <= 4 ? 1 : target.length <= 7 ? 1 : 2
  return attemptWords.some((w) => {
    if (Math.abs(w.length - target.length) > maxDist) return false
    return levenshtein(w, target) <= maxDist
  })
}

export function scoreRecallAttempt(
  studentInput: string,
  expectedText: string,
  confidence: ConfidenceLevel = 'shaky',
): ScoreResult {
  const attemptClean = (studentInput ?? '').trim()
  const expectedClean = (expectedText ?? '').trim()

  if (!attemptClean) {
    return {
      score: 0,
      verdict: 'miss',
      matched: [],
      missing: extractKeywords(expectedClean),
      feedback: 'No answer entered. Try writing even a single key term before revealing.',
      isHighConfidenceError: confidence === 'sure',
    }
  }

  if (!expectedClean) {
    return {
      score: 100,
      verdict: 'sure',
      matched: extractKeywords(attemptClean),
      missing: [],
      feedback: 'Recorded your response.',
      isHighConfidenceError: false,
    }
  }

  const normAttempt = attemptClean.toLowerCase().replace(/[^\w\s-]/g, ' ').replace(/\s+/g, ' ').trim()
  const normExpected = expectedClean.toLowerCase().replace(/[^\w\s-]/g, ' ').replace(/\s+/g, ' ').trim()

  if (normAttempt === normExpected) {
    return {
      score: 100,
      verdict: 'sure',
      matched: extractKeywords(expectedClean),
      missing: [],
      feedback: 'Exact match. Strong retrieval.',
      isHighConfidenceError: false,
    }
  }

  const expectedKeys = extractKeywords(expectedClean)
  const attemptWords = extractKeywords(attemptClean)

  // Handle single short non-stopword/edge tokens gracefully
  const targets = expectedKeys.length > 0 ? expectedKeys : normExpected.split(' ').filter(Boolean)
  const candidates = attemptWords.length > 0 ? attemptWords : normAttempt.split(' ').filter(Boolean)

  if (targets.length === 0) {
    return {
      score: 0,
      verdict: 'miss',
      matched: [],
      missing: [],
      feedback: 'Could not compare against an empty target passage.',
      isHighConfidenceError: false,
    }
  }

  const matched: string[] = []
  const missing: string[] = []

  for (const key of targets) {
    if (fuzzyMatches(key, candidates)) {
      matched.push(key)
    } else {
      missing.push(key)
    }
  }

  const rawRatio = matched.length / targets.length
  const score = Math.max(0, Math.min(100, Math.round(rawRatio * 100)))
  const verdict: ScoreResult['verdict'] =
    score >= 80 ? 'sure' : score >= 40 ? 'partial' : 'miss'

  const isHighConfidenceError = confidence === 'sure' && score < 50

  let feedback: string
  if (verdict === 'sure') {
    feedback = missing.length === 0
      ? 'You captured all the key concepts.'
      : `Solid recall. Minor missing term${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}.`
  } else if (verdict === 'partial') {
    feedback = `Partial recall — you hit ${matched.length} of ${targets.length} key terms. Review: ${missing.join(', ')}.`
  } else if (isHighConfidenceError) {
    feedback = 'High-confidence miss flagged for Weak Spots. Re-anchor this passage carefully.'
  } else {
    feedback = missing.length > 0
      ? `Missed key terms: ${missing.join(', ')}. Try checking the hint or sentence context.`
      : 'Close gap — compare your wording against the revealed phrase.'
  }

  return {
    score,
    verdict,
    matched,
    missing,
    feedback,
    isHighConfidenceError,
  }
}
