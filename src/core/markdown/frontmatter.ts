import { parse as parseYaml } from 'yaml'

export interface FrontmatterDoubt {
  term: string
  answer: string
}

export interface NoteFrontmatter {
  id?: string
  title?: string
  subject?: string
  topic?: string
  tags: string[]
  source?: string
  doubts: FrontmatterDoubt[]
}

export interface ParsedDocument {
  frontmatter: NoteFrontmatter
  body: string
}

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/

function parseDoubtsField(raw: unknown): FrontmatterDoubt[] {
  if (!raw) return []
  const out: FrontmatterDoubt[] = []

  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue
      const rec = item as Record<string, unknown>
      const term = typeof rec.term === 'string' ? rec.term.trim() : typeof rec.key === 'string' ? rec.key.trim() : ''
      const answer = typeof rec.answer === 'string' ? rec.answer.trim() : typeof rec.explanation === 'string' ? rec.explanation.trim() : ''
      if (term && answer) out.push({ term, answer })
    }
    return out
  }

  if (typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      const term = k.trim()
      const answer = typeof v === 'string' ? v.trim() : ''
      if (term && answer) out.push({ term, answer })
    }
  }

  return out
}

export function parseFrontmatter(rawMd: string): ParsedDocument {
  const match = rawMd.match(FRONTMATTER_RE)
  if (!match) {
    return {
      frontmatter: { tags: [], doubts: [] },
      body: rawMd,
    }
  }

  let parsed: Record<string, unknown> = {}
  try {
    const result = parseYaml(match[1])
    if (result && typeof result === 'object' && !Array.isArray(result)) {
      parsed = result as Record<string, unknown>
    }
  } catch {
    return {
      frontmatter: { tags: [], doubts: [] },
      body: rawMd,
    }
  }

  const rawTags = parsed.tags
  const tags = Array.isArray(rawTags)
    ? rawTags.map((t) => String(t).trim()).filter(Boolean)
    : typeof rawTags === 'string'
      ? rawTags.split(',').map((t) => t.trim()).filter(Boolean)
      : []

  return {
    frontmatter: {
      id: typeof parsed.id === 'string' ? parsed.id.trim() : undefined,
      title: typeof parsed.title === 'string' ? parsed.title.trim() : undefined,
      subject: typeof parsed.subject === 'string' ? parsed.subject.trim() : undefined,
      topic: typeof parsed.topic === 'string' ? parsed.topic.trim() : undefined,
      tags,
      source: typeof parsed.source === 'string' ? parsed.source.trim() : undefined,
      doubts: parseDoubtsField(parsed.definitions),
    },
    body: rawMd.slice(match[0].length),
  }
}

export function deriveNoteTitle(rawMd: string, fallback = 'Untitled Note'): string {
  const { frontmatter, body } = parseFrontmatter(rawMd)
  if (frontmatter.title) return frontmatter.title
  const h1Match = body.match(/^#\s+(.+)$/m)
  if (h1Match) return h1Match[1].trim()
  if (frontmatter.topic) return frontmatter.topic
  return fallback
}
