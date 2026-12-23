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

const MAX_RENDER_CACHE_SIZE = 50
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
        'target',
        'rel',
        'loading',
        'referrerpolicy',
        'data-mermaid',
        'data-study-kind',
        'data-study-payload',
        'data-answer',
        'data-mcq-opt',
        'data-tf-opt',
        'data-fc-toggle',
        'data-qna-toggle',
      ],
    })
  }
  return fallbackSanitize(unsafeHtml)
}

function decodeHtmlEntities(val: string): string {
  return val
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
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

function renderInlineMd(val: string): string {
  return marked.parseInline(val, { async: false, gfm: true }) as string
}

function wrapScrollableBlocks(html: string): string {
  return html.replace(
    /<table([\s\S]*?)<\/table>/gi,
    '<div class="ospre-table-scroll"><table$1</table></div>',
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

    if (
      cleanLang === 'mcq' ||
      cleanLang === 'mcq-static' ||
      cleanLang === 'flashcard' ||
      cleanLang === 'qna' ||
      cleanLang === 'qna-static' ||
      cleanLang === 'tf' ||
      cleanLang === 'truefalse' ||
      cleanLang === 'tf-static'
    ) {
      const parsed = parseStudyBlock(cleanLang, text)
      if (parsed?.kind === 'mcq') {
        const isStatic = parsed.mode === 'static'
        const optsHtml = parsed.options
          .map((o) => {
            const isCorrect = o.key === parsed.answer
            const borderClass = isStatic && isCorrect ? 'border-(--hl-recall-sure) bg-(--hl-recall-sure)/10' : 'border-border-subtle bg-canvas'
            return `<button type="button" ${isStatic ? 'disabled' : `data-mcq-opt="${escapeAttr(o.key)}" data-answer="${escapeAttr(parsed.answer)}"`} class="ospre-mcq-opt flex w-full items-center gap-2 rounded border ${borderClass} px-3 py-2 text-left text-xs text-text-primary ${isStatic ? '' : 'hover:border-accent'}"><span class="font-mono font-semibold text-accent">${escapeHtml(o.key)}</span><span>${renderInlineMd(o.text)}</span></button>`
          })
          .join('')
        return `<div class="ospre-study-widget my-5 rounded-lg border border-border-strong bg-surface p-4 font-sans" data-study-kind="mcq"><div class="mb-2.5 text-xs font-semibold text-text-primary">${renderInlineMd(parsed.question)}</div><div class="space-y-1.5">${optsHtml}</div>${parsed.explanation ? `<p class="ospre-mcq-exp mt-2.5 ${isStatic ? '' : 'hidden '}text-xs text-text-secondary">${renderInlineMd(parsed.explanation)}</p>` : ''}</div>\n`
      }
      if (parsed?.kind === 'flashcard') {
        return `<div class="ospre-study-widget my-5 rounded-lg border border-border-strong bg-surface p-4 font-sans" data-study-kind="flashcard"><div class="text-xs font-semibold text-text-primary">${renderInlineMd(parsed.front)}</div><div class="ospre-fc-back mt-2.5 hidden border-t border-border-subtle pt-2.5 text-xs text-text-secondary">${renderInlineMd(parsed.back)}</div><button type="button" data-fc-toggle="true" class="mt-3 rounded border border-border-subtle bg-canvas px-2.5 py-1 text-[11px] font-medium text-accent hover:border-accent">Flip Answer</button></div>\n`
      }
      if (parsed?.kind === 'qna') {
        const isStatic = parsed.mode === 'static'
        return `<div class="ospre-study-widget my-5 rounded-lg border border-border-strong bg-surface p-4 font-sans" data-study-kind="qna"><div class="text-xs font-semibold text-text-primary">${renderInlineMd(parsed.question)}</div><div class="ospre-qna-ans mt-2.5 ${isStatic ? '' : 'hidden '}border-t border-border-subtle pt-2.5 text-xs text-text-secondary">${renderInlineMd(parsed.answer)}</div>${isStatic ? '' : '<button type="button" data-qna-toggle="true" class="mt-3 rounded border border-border-subtle bg-canvas px-2.5 py-1 text-[11px] font-medium text-accent hover:border-accent">Reveal Answer</button>'}</div>\n`
      }
      if (parsed?.kind === 'tf') {
        const isStatic = parsed.mode === 'static'
        const trueCls = isStatic && parsed.answer === 'true' ? 'border-(--hl-recall-sure) bg-(--hl-recall-sure)/10' : 'border-border-subtle bg-canvas'
        const falseCls = isStatic && parsed.answer === 'false' ? 'border-(--hl-recall-sure) bg-(--hl-recall-sure)/10' : 'border-border-subtle bg-canvas'
        return `<div class="ospre-study-widget my-5 rounded-lg border border-border-strong bg-surface p-4 font-sans" data-study-kind="tf"><div class="mb-2.5 text-xs font-semibold text-text-primary">${renderInlineMd(parsed.statement)}</div><div class="grid grid-cols-2 gap-2"><button type="button" ${isStatic ? 'disabled' : `data-tf-opt="true" data-answer="${escapeAttr(parsed.answer)}"`} class="rounded border ${trueCls} px-3 py-2 text-xs font-medium text-text-primary ${isStatic ? '' : 'hover:border-accent'}">True</button><button type="button" ${isStatic ? 'disabled' : `data-tf-opt="false" data-answer="${escapeAttr(parsed.answer)}"`} class="rounded border ${falseCls} px-3 py-2 text-xs font-medium text-text-primary ${isStatic ? '' : 'hover:border-accent'}">False</button></div>${parsed.explanation ? `<p class="ospre-tf-exp mt-2.5 ${isStatic ? '' : 'hidden '}text-xs text-text-secondary">${renderInlineMd(parsed.explanation)}</p>` : ''}</div>\n`
      }
    }

    return `<div class="ospre-code-scroll"><pre><code class="language-${escapeAttr(cleanLang)}">${escapeHtml(text)}</code></pre></div>\n`
  }

  renderer.link = ({ href, title, tokens }) => {
    const inner = renderer.parser.parseInline(tokens)
    const safeHref = escapeAttr(href ?? '')
    const isExternal = /^https?:\/\//i.test(href ?? '')
    const titleAttr = title ? ` title="${escapeAttr(title)}"` : ''
    const extAttrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : ''
    return `<a href="${safeHref}"${titleAttr}${extAttrs}>${inner}</a>`
  }

  renderer.image = ({ href, title, text }) => {
    const safeSrc = escapeAttr(href ?? '')
    const safeAlt = escapeAttr(text ?? '')
    const titleAttr = title ? ` title="${escapeAttr(title)}"` : ''
    const caption = text?.trim()
      ? `<figcaption class="mt-2 text-center font-sans text-xs text-text-muted">${escapeHtml(text.trim())}</figcaption>`
      : ''
    return `<figure class="my-5"><img src="${safeSrc}" alt="${safeAlt}"${titleAttr} loading="lazy" referrerpolicy="no-referrer" />${caption}</figure>\n`
  }

  renderer.heading = ({ tokens, depth }) => {
    const inner = renderer.parser.parseInline(tokens)
    const plain = decodeHtmlEntities(inner.replace(/<[^>]+>/g, ''))
      .replace(/^#+\s*/, '')
      .replace(/\s+#+$/, '')
      .trim()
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

  if (renderCache.size >= MAX_RENDER_CACHE_SIZE) {
    const oldestKey = renderCache.keys().next().value
    if (oldestKey !== undefined) renderCache.delete(oldestKey)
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
