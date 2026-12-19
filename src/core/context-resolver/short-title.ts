export interface ShortTitleResult {
  title: string
  source: 'heading' | 'concept' | 'heuristic' | 'manual'
}

export interface BookmarkMetaResult {
  title: string
  subtext: string
  source: ShortTitleResult['source']
}

const FILLER_PREFIXES = [
  /^(in order to|it is important to note that|note that|basically|essentially|simply put|in summary|for example|that is|this means that|as a result|unlike most|by contrast|even an)\s+/i,
  /^(the|a|an|this|that|these|those|our|your|its)\s+/i,
]

export function generateShortTitle(rawText: string, heading?: string): ShortTitleResult {
  let cleaned = (rawText ?? '')
    .replace(/[`*_~#>]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  for (const prefix of FILLER_PREFIXES) {
    cleaned = cleaned.replace(prefix, '').trim()
  }

  cleaned = cleaned.replace(/^[^\w]+|[^\w]+$/g, '').trim()

  if (!cleaned) {
    const cleanHeading = (heading ?? '')
      .replace(/[`*_~#>]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (cleanHeading) {
      return {
        title: cleanHeading.split(/\s+/).slice(0, 7).join(' '),
        source: 'heading',
      }
    }
    return { title: 'Untitled Note Excerpt', source: 'heuristic' }
  }

  const words = cleaned.split(/\s+/).filter(Boolean).slice(0, 7)
  const rawTitle = words.join(' ').replace(/[,:;.\-–—]+$/g, '').trim()
  const title = rawTitle ? rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1) : 'Untitled Note Excerpt'

  return { title, source: 'heuristic' }
}

/**
 * Bookmark-specific title + subtext extractor.
 * Prefers known concepts (frontmatter doubt terms or bold terms in the note) inside
 * the dropped/selected text, and puts the remaining/context text cleanly into subtext.
 */
export function generateBookmarkMeta(
  rawText: string,
  heading?: string,
  knownConcepts: string[] = [],
): BookmarkMetaResult {
  const fullClean = (rawText ?? '').replace(/[`*_~#>]+/g, '').replace(/\s+/g, ' ').trim()
  if (!fullClean) {
    return {
      title: heading ? generateShortTitle(heading).title : 'Bookmark',
      subtext: '',
      source: heading ? 'heading' : 'heuristic',
    }
  }

  const lowerFull = fullClean.toLowerCase()

  // 1. Check if the text contains a known concept (bold term or frontmatter doubt term)
  const matchedConcept = knownConcepts
    .map((c) => c.trim())
    .filter((c) => c.length >= 3 && c.length <= 42)
    .sort((a, b) => b.length - a.length)
    .find((concept) => lowerFull.includes(concept.toLowerCase()))

  if (matchedConcept) {
    const title = matchedConcept.charAt(0).toUpperCase() + matchedConcept.slice(1)
    const subtext = fullClean.length > matchedConcept.length + 6
      ? fullClean.slice(0, 140)
      : heading ?? ''
    return { title, subtext, source: 'concept' }
  }

  // 2. If text is long (> 7 words), extract a clean 3–5 word title and keep the rest as subtext
  const words = fullClean.split(/\s+/).filter(Boolean)
  if (words.length > 7) {
    const short = generateShortTitle(fullClean, heading)
    const title = short.title.split(/\s+/).slice(0, 5).join(' ')
    const subtext = fullClean.slice(0, 140)
    return { title, subtext, source: short.source }
  }

  // 3. Short snippet itself becomes the title; heading serves as subtext
  const short = generateShortTitle(fullClean, heading)
  return {
    title: short.title,
    subtext: heading ?? '',
    source: short.source,
  }
}
