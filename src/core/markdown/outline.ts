export interface OutlineHeading {
  id: string
  level: 1 | 2 | 3
  text: string
  children: OutlineHeading[]
}

export interface FlatHeading {
  id: string
  level: 1 | 2 | 3
  text: string
}

export function slugifyHeading(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-') || 'section'
  )
}

export function buildOutlineTree(headings: FlatHeading[]): OutlineHeading[] {
  const roots: OutlineHeading[] = []
  const stack: OutlineHeading[] = []

  for (const h of headings) {
    const node: OutlineHeading = {
      id: h.id,
      level: h.level,
      text: h.text,
      children: [],
    }

    // Pop stack until we find a heading with strictly smaller level.
    // Handles skipped levels (e.g., H1 -> H3) gracefully without crashing.
    while (stack.length > 0 && stack[stack.length - 1].level >= node.level) {
      stack.pop()
    }

    if (stack.length === 0) {
      roots.push(node)
    } else {
      stack[stack.length - 1].children.push(node)
    }
    stack.push(node)
  }

  return roots
}

export function extractHeadingsFromMarkdown(markdownBody: string): FlatHeading[] {
  const headings: FlatHeading[] = []
  const seen = new Map<string, number>()
  const lines = markdownBody.split(/\r?\n/)
  let inFence = false

  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence) continue

    const match = line.match(/^(#{1,3})\s+(.+?)\s*#*\s*$/)
    if (!match) continue

    const level = match[1].length as 1 | 2 | 3
    const rawText = match[2].replace(/[*_`~]/g, '').trim()
    if (!rawText) continue

    const baseSlug = slugifyHeading(rawText)
    const count = seen.get(baseSlug) ?? 0
    seen.set(baseSlug, count + 1)
    const id = count === 0 ? baseSlug : `${baseSlug}-${count}`

    headings.push({ id, level, text: rawText })
  }

  return headings
}
