export interface McqBlock {
  kind: 'mcq'
  mode: 'interactive' | 'static'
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
  mode: 'interactive' | 'static'
  question: string
  answer: string
}

export interface TrueFalseBlock {
  kind: 'tf'
  mode: 'interactive' | 'static'
  statement: string
  answer: 'true' | 'false'
  explanation: string
}

export type StudyBlock = McqBlock | FlashcardBlock | QnaBlock | TrueFalseBlock

export function parseStudyBlock(lang: string, raw: string): StudyBlock | null {
  const kind = lang.trim().toLowerCase()
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  if (kind === 'mcq' || kind === 'mcq-static') {
    let question = ''
    const options: Array<{ key: string; text: string }> = []
    let answer = ''
    let explanation = ''
    let mode: 'interactive' | 'static' = kind === 'mcq-static' ? 'static' : 'interactive'

    for (const line of lines) {
      if (/^Mode:\s*static/i.test(line)) mode = 'static'
      else if (/^Q:\s*/i.test(line)) question = line.replace(/^Q:\s*/i, '').trim()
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
    return { kind: 'mcq', mode, question, options, answer, explanation }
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

  if (kind === 'qna' || kind === 'qna-static') {
    let question = ''
    let answer = ''
    let mode: 'interactive' | 'static' = kind === 'qna-static' ? 'static' : 'interactive'
    for (const line of lines) {
      if (/^Mode:\s*static/i.test(line)) mode = 'static'
      else if (/^Q:\s*/i.test(line)) question = line.replace(/^Q:\s*/i, '').trim()
      else if (/^A:\s*/i.test(line)) answer = line.replace(/^A:\s*/i, '').trim()
    }
    if (!question || !answer) return null
    return { kind: 'qna', mode, question, answer }
  }

  if (kind === 'tf' || kind === 'truefalse' || kind === 'tf-static') {
    let statement = ''
    let answer: 'true' | 'false' | '' = ''
    let explanation = ''
    let mode: 'interactive' | 'static' = kind === 'tf-static' ? 'static' : 'interactive'
    for (const line of lines) {
      if (/^Mode:\s*static/i.test(line)) mode = 'static'
      else if (/^(Q|S|Statement):\s*/i.test(line)) statement = line.replace(/^(Q|S|Statement):\s*/i, '').trim()
      else if (/^(A|Answer):\s*/i.test(line)) {
        const val = line.replace(/^(A|Answer):\s*/i, '').trim().toLowerCase()
        if (val.startsWith('t')) answer = 'true'
        else if (val.startsWith('f')) answer = 'false'
      } else if (/^Explanation:\s*/i.test(line)) {
        explanation = line.replace(/^Explanation:\s*/i, '').trim()
      }
    }
    if (!statement || !answer) return null
    return { kind: 'tf', mode, statement, answer, explanation }
  }

  return null
}

export function extractStudyBlocksFromMarkdown(rawMd: string): StudyBlock[] {
  const blocks: StudyBlock[] = []
  const fenceRe = /```(mcq-static|mcq|flashcard|qna-static|qna|tf-static|tf|truefalse)\r?\n([\s\S]*?)```/gi
  let match: RegExpExecArray | null
  while ((match = fenceRe.exec(rawMd)) !== null) {
    const parsed = parseStudyBlock(match[1], match[2])
    if (parsed) blocks.push(parsed)
  }
  return blocks
}
