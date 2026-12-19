export const NOTE_AI_PROMPT = `Write a clean, well-structured Markdown study note formatted for Ospre. Follow these rules:

1. Start with YAML frontmatter:
---
id: unique-kebab-id
subject: Subject Name
topic: Chapter or Topic
tags: [tag1, tag2]
doubts:
  - term: Key Term 1
    answer: Concise 1-2 sentence explanation anchored to this topic.
  - term: Key Term 2
    answer: Concise 1-2 sentence explanation.
---

2. Use clear # H1, ## H2, and ### H3 headings for the outline.
3. Bold (**term**) high-yield concepts and define acronyms as **ACRONYM** (full expansion).
4. Include a \`\`\`mermaid\`\`\` diagram when a process or hierarchy helps.
5. Embed interactive study blocks where helpful:

\`\`\`mcq
Q: Question text?
A) Option A
B) Option B
C) Option C
D) Option D
Answer: B
Explanation: Why B is correct.
\`\`\`

\`\`\`flashcard
Front: Prompt or concept
Back: Concise answer
\`\`\`

\`\`\`qna
Q: Short-answer question?
A: Key points expected in the answer.
\`\`\``

export const TEST_AI_PROMPT = `Generate a Markdown study test formatted for Ospre's Mock Tests. Use standard Markdown with a # Title and any mix of \`\`\`mcq\`\`\`, \`\`\`qna\`\`\`, and \`\`\`flashcard\`\`\` blocks:

\`\`\`mcq
Q: Which complex in the electron transport chain does not pump protons?
A) Complex I
B) Complex II
C) Complex III
D) Complex IV
Answer: B
Explanation: Complex II (succinate dehydrogenase) oxidizes FADH2 without pumping H+.
\`\`\`

\`\`\`qna
Q: Why does hypoxia halt ATP synthesis?
A: Oxygen is the final electron acceptor at Complex IV; without it, electrons back up and proton pumping stops.
\`\`\`

\`\`\`flashcard
Front: Proton-motive force
Back: Electrochemical H+ gradient across the inner mitochondrial membrane driving ATP synthase.
\`\`\``
