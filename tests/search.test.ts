import { describe, expect, it } from 'vitest'
import { matchesPlainQuery, sanitizeFtsQuery } from '../src/core/storage/search-sanitize'

describe('FTS5 query sanitization', () => {
  it('escapes FTS5 operators, quotes, and wildcards safely', () => {
    expect(sanitizeFtsQuery('ATP AND OR "proton"*')).toBe('"ATP"* AND "proton"*')
    expect(sanitizeFtsQuery('""*** AND OR')).toBe('')
    expect(sanitizeFtsQuery('mitochondria (inner)')).toBe('"mitochondria"* AND "inner"*')
  })

  it('supports plain fallback matching across terms', () => {
    const doc = 'Mitochondria convert chemical energy into ATP'
    expect(matchesPlainQuery(doc, 'mitochondria ATP')).toBe(true)
    expect(matchesPlainQuery(doc, 'chloroplast ATP')).toBe(false)
    expect(matchesPlainQuery(doc, 'ATP AND "energy"*')).toBe(true)
  })
})
