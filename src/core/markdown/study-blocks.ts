export interface McqBlock {
  kind: 'mcq'
  question: string
  options: Array<{ key: string; text: string }>
  answer: string
  explanation: string
}

export interface FlashcardBlock {
  kind: 'flashcard'
  front: string
  back: string
}

export interface QnaBlock {
  kind: 'qna'
  question: string
  answer: string
}

export type StudyBlock = McqBlock | FlashcardBlock | QnaBlock

export function parseStudyBlock(lang: string, raw: string): StudyBlock | null {
  const kind = lang.trim().toLowerCase()
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  if (kind === 'mcq') {
    let question = ''
    const options: Array<{ key: string; text: string }> = []
    let answer = ''
    let explanation = ''

    for (const line of lines) {
      if (/^Q:\s*/i.test(line)) question = line.replace(/^Q:\s*/i, '').trim()
      else if (/^([A-D])[).]\s*/i.test(line)) {
        const m = line.match(/^([A-D])[).]\s*(.+)$/i)
        if (m) options.push({ key: m[1].toUpperCase(), text: m[2].trim() })
      } else if (/^Answer:\s*/i.test(line)) {
        answer = line.replace(/^Answer:\s*/i, '').trim().toUpperCase().slice(0, 1)
      } else if (/^Explanation:\s*/i.test(line)) {
        explanation = line.replace(/^Explanation:\s*/i, '').trim()
      }
    }

    if (!question || options.length < 2 || !answer) return null
    return { kind: 'mcq', question, options, answer, explanation }
  }

  if (kind === 'flashcard') {
    let front = ''
    let back = ''
    for (const line of lines) {
      if (/^Front:\s*/i.test(line)) front = line.replace(/^Front:\s*/i, '').trim()
      else if (/^Back:\s*/i.test(line)) back = line.replace(/^Back:\s*/i, '').trim()
    }
    if (!front || !back) return null
    return { kind: 'flashcard', front, back }
  }

  if (kind === 'qna') {
    let question = ''
    let answer = ''
    for (const line of lines) {
      if (/^Q:\s*/i.test(line)) question = line.replace(/^Q:\s*/i, '').trim()
      else if (/^A:\s*/i.test(line)) answer = line.replace(/^A:\s*/i, '').trim()
    }
    if (!question || !answer) return null
    return { kind: 'qna', question, answer }
  }

  return null
}

export function extractStudyBlocksFromMarkdown(rawMd: string): StudyBlock[] {
  const blocks: StudyBlock[] = []
  const fenceRe = /```(mcq|flashcard|qna)\r?\n([\s\S]*?)```/gi
  let match: RegExpExecArray | null
  while ((match = fenceRe.exec(rawMd)) !== null) {
    const parsed = parseStudyBlock(match[1], match[2])
    if (parsed) blocks.push(parsed)
  }
  return blocks
}
