import { describe, expect, it } from 'vitest'
import { analyzeDoubtInNote, matchFrontmatterDoubt } from '../src/core/doubt/doubt-engine'
import { resolveSelectionContext } from '../src/core/context-resolver/resolver'
import { generateBookmarkMeta } from '../src/core/context-resolver/short-title'
import { parseFrontmatter } from '../src/core/markdown/frontmatter'

const SAMPLE_MD = `---
subject: Biology
topic: Cell Energy
definitions:
  - term: mitochondria
    answer: Double-membraned organelles producing ATP via oxidative phosphorylation.
  - term: ATP synthase
    answer: Rotary enzyme that phosphorylates ADP into ATP using the proton gradient.
---

# Cell Energy

**Mitochondria** convert glucose into **ATP** (adenosine triphosphate), the primary energy currency.

## The Proton Gradient

Protons flow back through **ATP synthase**, driving catalysis.

### Hypoxia

Without oxygen, proton pumping ceases and ATP production drops sharply.
`

describe('frontmatter doubts, bookmark mode & context resolver', () => {
  it('parses frontmatter doubts list and matches multi-word selections', () => {
    const { frontmatter } = parseFrontmatter(SAMPLE_MD)
    expect(frontmatter.doubts).toHaveLength(2)

    const hit = matchFrontmatterDoubt(frontmatter.doubts, 'synthase')
    expect(hit?.term).toBe('ATP synthase')

    const analyzed = analyzeDoubtInNote(SAMPLE_MD, 'mitochondria', 'Mitochondria convert glucose.', 'Cell Energy')
    expect(analyzed.frontmatterMatch?.term).toBe('mitochondria')
  })

  it('extracts concept title and subtext in bookmark mode', () => {
    const meta = generateBookmarkMeta(
      'Protons flow back into the matrix exclusively through ATP synthase complexes.',
      'The Proton Gradient',
      ['ATP synthase', 'cristae'],
    )
    expect(meta.title).toBe('ATP synthase')
    expect(meta.source).toBe('concept')
    expect(meta.subtext).toContain('Protons flow back')
  })
  it('finds hidden answers across the note for a selected term', () => {
    const res = analyzeDoubtInNote(SAMPLE_MD, 'ATP', 'ATP production drops sharply.', 'Hypoxia')
    expect(res.hasHiddenAnswerInNote).toBe(true)
    expect(res.directAnswer).not.toBeNull()
    expect(res.directAnswer?.sentence.toLowerCase()).toContain('atp')
  })

  it('suggests acronym expansion from full note context', () => {
    const block = 'Cells rely on ATP to power transport.'
    const start = block.indexOf('ATP')
    const ctx = resolveSelectionContext({
      blockText: block,
      rawStart: start,
      rawEnd: start + 3,
      heading: 'Cell Energy',
      fullNoteBody: SAMPLE_MD,
    })
    expect(ctx.suggestion).not.toBeNull()
    expect(ctx.suggestion?.suggestedText).toContain('adenosine triphosphate')
  })

  it('matches partial word stems to defined bold concepts', () => {
    const block = 'The mitochond structure contains cristae.'
    const start = block.indexOf('mitochond')
    const ctx = resolveSelectionContext({
      blockText: block,
      rawStart: start,
      rawEnd: start + 9,
      heading: 'Cell Energy',
      fullNoteBody: SAMPLE_MD,
    })
    expect(ctx.suggestion?.suggestedText).toBe('Mitochondria')
  })

  it('avoids returning the highlighted sentence when another answer exists', () => {
    const res = analyzeDoubtInNote(
      SAMPLE_MD,
      'ATP',
      'Without oxygen, proton pumping ceases and ATP production drops sharply.',
      'Hypoxia',
    )
    expect(res.directAnswer).not.toBeNull()
    expect(res.directAnswer?.sentence).not.toContain('proton pumping ceases')
    expect(res.directAnswer?.sentence.toLowerCase()).toContain('atp')
  })

  it('returns null answers honestly for terms outside the note', () => {
    const res = analyzeDoubtInNote(SAMPLE_MD, 'photosynthesis', 'Plants use sunlight.', 'Hypoxia')
    expect(res.frontmatterMatch).toBeNull()
    expect(res.directAnswer).toBeNull()
    expect(res.hasHiddenAnswerInNote).toBe(false)
  })

  it('accepts an optional embedding similarity scorer for semantic retrieval', () => {
    const res = analyzeDoubtInNote(
      SAMPLE_MD,
      'cellular powerhouse',
      'Cells need energy.',
      'Cell Energy',
      undefined,
      (_query, candidate) =>
        candidate.toLowerCase().includes('mitochondria') ? 0.9 : 0,
    )
    expect(res.directAnswer?.sentence.toLowerCase()).toContain('mitochondria')
  })
})
