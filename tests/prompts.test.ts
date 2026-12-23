import { describe, expect, it } from 'vitest'
import { NOTE_AI_PROMPT, TEST_AI_PROMPT } from '../src/core/prompts/ai-prompts'

describe('Ospre AI prompts cover research and full app capabilities', () => {
  it('note prompt mandates online research, citations, and every study feature', () => {
    expect(NOTE_AI_PROMPT).toMatch(/MANDATORY ONLINE RESEARCH/)
    expect(NOTE_AI_PROMPT).toMatch(/## Sources/)
    expect(NOTE_AI_PROMPT).toContain('definitions:')
    expect(NOTE_AI_PROMPT).toContain('mermaid')
    expect(NOTE_AI_PROMPT).toContain('mcq')
    expect(NOTE_AI_PROMPT).toContain('qna')
    expect(NOTE_AI_PROMPT).toContain('flashcard')
    expect(NOTE_AI_PROMPT).toMatch(/H1–H3|H1-H3/)
  })

  it('test prompt mandates online verification and all supported question blocks', () => {
    expect(TEST_AI_PROMPT).toMatch(/MANDATORY ONLINE RESEARCH/)
    expect(TEST_AI_PROMPT).toMatch(/## Sources/)
    expect(TEST_AI_PROMPT).toContain('```mcq')
    expect(TEST_AI_PROMPT).toContain('```qna')
    expect(TEST_AI_PROMPT).toContain('```flashcard')
    expect(TEST_AI_PROMPT).toMatch(/Answer:/)
  })
})
