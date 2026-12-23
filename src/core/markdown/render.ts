import { marked, Renderer } from 'marked'
import DOMPurify from 'dompurify'
import { parseFrontmatter, type NoteFrontmatter } from './frontmatter'
import { parseStudyBlock } from './study-blocks'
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
      ADD_ATTR: [
        'data-mermaid',
        'data-study-kind',
        'data-study-payload',
        'data-answer',
        'data-mcq-opt',
        'data-fc-toggle',
        'data-qna-toggle',
      ],
    })
  }
  return fallbackSanitize(unsafeHtml)
}

function escapeAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function escapeHtml(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function wrapScrollableBlocks(html: string): string {
  return html
    .replace(/<table([\s\S]*?)<\/table>/gi, '<div class="ospre-table-scroll"><table$1</table></div>')
    .replace(
      /(<div class="ospre-mermaid"[^>]*>[\s\S]*?<\/div>)|(<pre[\s\S]*?<\/pre>)/gi,
      (match, mermaidDiv: string | undefined, preBlock: string | undefined) => {
        if (mermaidDiv) return mermaidDiv
        return preBlock ? `<div class="ospre-code-scroll">${preBlock}</div>` : match
      },
    )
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
  renderer.code = ({ text, lang }) => {
    const cleanLang = (lang ?? '').trim().toLowerCase()
    if (cleanLang === 'mermaid') {
      return `<div class="ospre-mermaid" data-mermaid="${escapeAttr(text)}"><pre><code>${escapeHtml(text)}</code></pre></div>\n`
    }

    if (cleanLang === 'mcq' || cleanLang === 'flashcard' || cleanLang === 'qna') {
      const parsed = parseStudyBlock(cleanLang, text)
      if (parsed?.kind === 'mcq') {
        const optsHtml = parsed.options
          .map(
            (o) =>
              `<button type="button" data-mcq-opt="${escapeAttr(o.key)}" data-answer="${escapeAttr(parsed.answer)}" class="ospre-mcq-opt flex w-full items-center gap-2 rounded border border-border-subtle bg-canvas px-3 py-2 text-left text-xs text-text-primary hover:border-accent"><span class="font-mono font-semibold text-accent">${escapeHtml(o.key)}</span><span>${escapeHtml(o.text)}</span></button>`,
          )
          .join('')
        return `<div class="ospre-study-widget my-5 rounded-lg border border-border-strong bg-surface p-4 font-sans" data-study-kind="mcq"><div class="mb-2.5 text-xs font-semibold text-text-primary">${escapeHtml(parsed.question)}</div><div class="space-y-1.5">${optsHtml}</div>${parsed.explanation ? `<p class="ospre-mcq-exp mt-2.5 hidden text-xs text-text-secondary">${escapeHtml(parsed.explanation)}</p>` : ''}</div>\n`
      }
      if (parsed?.kind === 'flashcard') {
        return `<div class="ospre-study-widget my-5 rounded-lg border border-border-strong bg-surface p-4 font-sans" data-study-kind="flashcard"><div class="text-xs font-semibold text-text-primary">${escapeHtml(parsed.front)}</div><div class="ospre-fc-back mt-2.5 hidden border-t border-border-subtle pt-2.5 text-xs text-text-secondary">${escapeHtml(parsed.back)}</div><button type="button" data-fc-toggle="true" class="mt-3 rounded border border-border-subtle bg-canvas px-2.5 py-1 text-[11px] font-medium text-accent hover:border-accent">Flip Answer</button></div>\n`
      }
      if (parsed?.kind === 'qna') {
        return `<div class="ospre-study-widget my-5 rounded-lg border border-border-strong bg-surface p-4 font-sans" data-study-kind="qna"><div class="text-xs font-semibold text-text-primary">${escapeHtml(parsed.question)}</div><div class="ospre-qna-ans mt-2.5 hidden border-t border-border-subtle pt-2.5 text-xs text-text-secondary">${escapeHtml(parsed.answer)}</div><button type="button" data-qna-toggle="true" class="mt-3 rounded border border-border-subtle bg-canvas px-2.5 py-1 text-[11px] font-medium text-accent hover:border-accent">Reveal Answer</button></div>\n`
      }
    }

    return `<pre><code class="language-${escapeAttr(cleanLang)}">${escapeHtml(text)}</code></pre>\n`
  }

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
