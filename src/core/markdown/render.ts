import { marked, Renderer } from 'marked'
import DOMPurify from 'dompurify'
import { parseFrontmatter, type NoteFrontmatter } from './frontmatter'
import {
  buildOutlineTree,
  slugifyHeading,
  type FlatHeading,
  type OutlineHeading,
} from './outline'

export interface RenderedNoteResult {
  html: string
  frontmatter: NoteFrontmatter
  body: string
  headings: FlatHeading[]
  outline: OutlineHeading[]
}

const renderCache = new Map<string, RenderedNoteResult>()

function fallbackSanitize(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s+(href|src)\s*=\s*(?:"javascript:[^"]*"|'javascript:[^']*'|javascript:[^\s>]+)/gi, '')
}

export function sanitizeHtml(unsafeHtml: string): string {
  if (typeof window !== 'undefined' && typeof DOMPurify?.sanitize === 'function') {
    return DOMPurify.sanitize(unsafeHtml, {
      USE_PROFILES: { html: true },
      FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form'],
      FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus'],
    })
  }
  return fallbackSanitize(unsafeHtml)
}

function wrapScrollableBlocks(html: string): string {
  return html
    .replace(/<table([\s\S]*?)<\/table>/gi, '<div class="ospre-table-scroll"><table$1</table></div>')
    .replace(/<pre([\s\S]*?)<\/pre>/gi, '<div class="ospre-code-scroll"><pre$1</pre></div>')
}

export function renderMarkdownOnce(
  noteId: string,
  contentHash: string,
  rawMd: string,
): RenderedNoteResult {
  const cacheKey = `${noteId}:${contentHash}`
  const cached = renderCache.get(cacheKey)
  if (cached) return cached

  const { frontmatter, body } = parseFrontmatter(rawMd)
  const headings: FlatHeading[] = []
  const seenSlugs = new Map<string, number>()

  const renderer = new Renderer()
  renderer.heading = ({ tokens, depth }) => {
    const inner = renderer.parser.parseInline(tokens)
    const plain = inner.replace(/<[^>]+>/g, '').trim()
    if (depth <= 3) {
      const base = slugifyHeading(plain)
      const count = seenSlugs.get(base) ?? 0
      seenSlugs.set(base, count + 1)
      const id = count === 0 ? base : `${base}-${count}`
      headings.push({ id, level: depth as 1 | 2 | 3, text: plain })
      return `<h${depth} id="${id}" data-heading-id="${id}">${inner}</h${depth}>\n`
    }
    return `<h${depth}>${inner}</h${depth}>\n`
  }

  const parsedHtml = marked.parse(body, {
    async: false,
    gfm: true,
    breaks: false,
    renderer,
  }) as string

  const wrapped = wrapScrollableBlocks(parsedHtml)
  const cleanHtml = sanitizeHtml(wrapped)

  const result: RenderedNoteResult = {
    html: cleanHtml,
    frontmatter,
    body,
    headings,
    outline: buildOutlineTree(headings),
  }

  renderCache.set(cacheKey, result)
  return result
}

export function invalidateNoteCache(noteId: string): void {
  const prefix = `${noteId}:`
  for (const key of renderCache.keys()) {
    if (key.startsWith(prefix)) {
      renderCache.delete(key)
    }
  }
}

export function clearRenderCache(): void {
  renderCache.clear()
}
