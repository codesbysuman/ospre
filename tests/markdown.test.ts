import { describe, expect, it } from 'vitest'
import { computeContentHash } from '../src/core/markdown/hash'
import { deriveNoteTitle, parseFrontmatter } from '../src/core/markdown/frontmatter'
import { buildOutlineTree, extractHeadingsFromMarkdown } from '../src/core/markdown/outline'
import { clearRenderCache, renderMarkdownOnce } from '../src/core/markdown/render'

describe('markdown pipeline & immutability', () => {
  it('preserves raw_md verbatim while parsing YAML frontmatter', () => {
    const raw = `---
id: test-01
subject: Physics
topic: Thermodynamics
tags: [entropy, exam-prep]
source: class-notes
---

# Laws of Thermodynamics

Energy is conserved.`
    const before = raw
    const { frontmatter, body } = parseFrontmatter(raw)

    expect(raw).toBe(before)
    expect(frontmatter.subject).toBe('Physics')
    expect(frontmatter.tags).toEqual(['entropy', 'exam-prep'])
    expect(body).toContain('# Laws of Thermodynamics')
    expect(deriveNoteTitle(raw)).toBe('Laws of Thermodynamics')
  })

  it('produces stable SHA-256 hashes that change when content changes', async () => {
    const h1 = await computeContentHash('# Hello')
    const h2 = await computeContentHash('# Hello')
    const h3 = await computeContentHash('# Hello!')

    expect(h1).toBe(h2)
    expect(h1).not.toBe(h3)
    expect(h1.length).toBeGreaterThanOrEqual(16)
  })

  it('handles skipped heading levels (H1 -> H3) cleanly in outline tree', () => {
    const md = `# Root\n\n### Deep Leaf\n\n## Second\n\n### Nested`
    const flat = extractHeadingsFromMarkdown(md)
    const tree = buildOutlineTree(flat)

    expect(flat).toHaveLength(4)
    expect(tree).toHaveLength(1)
    expect(tree[0].children).toHaveLength(2)
    expect(tree[0].children[0].level).toBe(3)
    expect(tree[0].children[1].children[0].text).toBe('Nested')
  })

  it('strips script tags and inline event handlers during sanitization', () => {
    clearRenderCache()
    const malicious = `# Safe\n\n<script>alert('xss')</script>\n\n<img src="x" onerror="evil()" />`
    const rendered = renderMarkdownOnce('xss-note', 'hash-1', malicious)

    expect(rendered.html).not.toContain('<script')
    expect(rendered.html).not.toContain('onerror=')
    expect(rendered.html).toContain('Safe')
  })
})
