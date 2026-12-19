import { describe, expect, it } from 'vitest'
import { snapOffsetsToWords } from '../src/core/context-resolver/snap'
import { resolveSelectionContext } from '../src/core/context-resolver/resolver'
import { generateShortTitle } from '../src/core/context-resolver/short-title'

describe('context resolver & short titles', () => {
  it('snaps mid-word and single-char selections to clean whole words', () => {
    const text = 'Mitochondria convert chemical energy into ATP.'
    const midWord = snapOffsetsToWords(text, 4, 8)
    expect(midWord.text).toBe('Mitochondria')
    expect(midWord.wasSnapped).toBe(true)

    const single = snapOffsetsToWords(text, 42, 43)
    expect(single.text).toBe('ATP')
  })

  it('returns suggestion: null when no candidate exceeds threshold', () => {
    const ctx = resolveSelectionContext({
      blockText: 'A quiet sentence about unrelated topics.',
      rawStart: 2,
      rawEnd: 7,
      heading: 'Thermodynamics',
      nearbyBoldTerms: ['Proton gradient'],
    })
    expect(ctx.suggestion).toBeNull()
  })

  it('proposes a nearby bold concept when it encloses the selection', () => {
    const block = 'Protons flow down their gradient through ATP synthase complexes.'
    const start = block.indexOf('ATP')
    const ctx = resolveSelectionContext({
      blockText: block,
      rawStart: start,
      rawEnd: start + 3,
      heading: 'The Proton Gradient',
      nearbyBoldTerms: ['ATP synthase'],
    })
    expect(ctx.suggestion).not.toBeNull()
    expect(ctx.suggestion?.suggestedText).toBe('ATP synthase')
  })

  it('strips filler prefixes and avoids undefined or stray punctuation in short titles', () => {
    const a = generateShortTitle('In order to maintain the proton gradient,')
    expect(a.title).not.toContain('undefined')
    expect(a.title.endsWith(',')).toBe(false)
    expect(a.title.split(/\s+/).length).toBeLessThanOrEqual(7)

    const b = generateShortTitle('', 'Oxidative Phosphorylation')
    expect(b.title).toBe('Oxidative Phosphorylation')
    expect(b.source).toBe('heading')
  })
})
