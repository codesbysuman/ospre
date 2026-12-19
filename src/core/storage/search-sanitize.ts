/**
 * Converts arbitrary user input into a safe SQLite FTS5 MATCH expression.
 * Strips operators like AND, OR, NOT, quotes, *, ^, (, ) that would cause
 * FTS5 syntax errors when users paste normal study queries or punctuation.
 */
export function sanitizeFtsQuery(rawQuery: string): string {
  const cleaned = rawQuery
    .replace(/["'()*^:~{}[\]\\|<>]/g, ' ')
    .replace(/\b(AND|OR|NOT|NEAR)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!cleaned) return ''

  const tokens = cleaned
    .split(' ')
    .map((t) => t.replace(/[^\w-]/g, '').trim())
    .filter((t) => t.length > 0)

  if (tokens.length === 0) return ''

  // Wrap each token in quotes with prefix match * for safe, responsive search
  return tokens.map((token) => `"${token}"*`).join(' AND ')
}

export function matchesPlainQuery(haystack: string, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase()
  if (!q) return false
  const lower = haystack.toLowerCase()
  const terms = q
    .replace(/["'()*^:~]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 0 && !/^(and|or|not)$/i.test(t))
  if (terms.length === 0) return false
  return terms.every((term) => lower.includes(term))
}
