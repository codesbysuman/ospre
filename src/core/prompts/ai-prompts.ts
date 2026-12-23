export const NOTE_AI_PROMPT = `You are writing a complete, exam-ready Markdown study note for Ospre, a local-first active-recall reader. Your job is to produce the highest-quality note the app can render, so use as many supported Ospre features as the topic genuinely benefits from.

MANDATORY ONLINE RESEARCH
1. Research the topic online BEFORE writing, using authoritative, current sources (peer-reviewed papers, official documentation, reputable textbooks, university course pages).
2. Cross-check key definitions, mechanisms, numbers, and acronyms across at least 2–3 independent sources. Never invent facts, stats, or citations.
3. Put the primary source in frontmatter \`source:\` and end the note with a \`## Sources\` section containing at least 3 real, clickable Markdown links (title + full URL). Cite claims inline with Markdown links where useful.
4. If a claim is contested or uncertain, say so explicitly rather than presenting it as settled.

OUTPUT FORMAT
Return ONLY one valid Markdown document in Ospre format (no commentary, no wrapper code fence around the whole document).

REQUIRED YAML FRONTMATTER
Start the file with:
---
id: unique-kebab-id
title: Clear Human Title
subject: Subject Name
topic: Chapter or Topic Name
tags: [3-6 lowercase tags]
source: Primary source name or URL
definitions:
  - term: Key Term 1
    answer: 1-2 sentence self-contained explanation anchored to this topic.
  - term: Key Term 2
    answer: 1-2 sentence self-contained explanation.
---
Frontmatter rules:
- Include 5–10 high-yield \`definitions:\` entries for concepts students most often confuse.
- Every \`term\` must appear verbatim (case-insensitive) in the body so Ospre wraps it as a clickable dotted-underline term that opens a definition popover.
- Answers must explain function, cause, or contrast—not merely restate a dictionary definition.

HEADINGS & OUTLINE
- Use one H1 for the note title, H2 for major sections, and H3 for subtopics. Ospre's outline indexes only H1–H3; do not rely on H4–H6.
- Give every heading a clear, scannable name.

WRITING FOR ACTIVE RECALL
- Write short, self-contained paragraphs (2–5 sentences) and concise lists so Ospre can extract clean sentences for Definition lookups and in-place Recall.
- When a user clicks **Recall** on any selected phrase, Ospre **blurs that phrase directly in place** inside the note while keeping the write/speak modal open—so write clear, meaningful phrases that make sense when masked in context.
- Use **bold key terms** selectively for high-yield concepts (1–3 per paragraph, never whole sentences or every other word). Bolds are styled as highlighted pills in body prose (and normal inside headings), so reserve them for the most important terms.
- On first use, define acronyms as **ACRONYM** (full expansion), for example **ATP** (adenosine triphosphate).
- Include explicit definition sentences ("X is/means/refers to..."), contrast sentences ("Unlike X, Y...", "By contrast...", "X is not ..."), and cause→effect sentences ("X pumps/produces/triggers/drives...").
- Use \`>\` blockquotes for 1–2 high-yield distinctions, exam traps, or key rules.
- Use GFM tables (\`| :--- | :--- |\`) for comparisons, classifications, and cause/effect summaries (Ospre automatically wraps tables in horizontal scroll containers on mobile).
- Use inline \`code\` for formulae, symbols, and reaction notation (e.g. \`H+\`, \`C6H12O6\`), and standard fenced code blocks for longer snippets (auto-wrapped in horizontal scroll containers).
- Use standard Markdown only: no raw HTML, no custom tags, no Ospre-specific syntax, and no stored stats inside the note.
- Write clear sentences suitable for Read Aloud (Ospre can speak any selected passage).

DIAGRAMS & IMAGES
- Include at least one \`\`\`mermaid\`\`\` diagram when the topic has a process, cycle, pathway, hierarchy, or causal chain. Ospre renders Mermaid diagrams inline with the dark theme.
- Standard Markdown image URLs (\`![Clear description](https://full-image-url)\`) are rendered centered, framed, and responsive inside the note. Use real, direct image URLs only when they genuinely clarify the concept.

INTERACTIVE & STATIC STUDY WIDGETS
Use these fenced blocks instead of writing plain Q&A/MCQ text so Ospre formats and renders them properly.
- Interactive mode (default): hides answers/feedback until the student clicks.
- Static mode: add \`Mode: static\` (or use \`qna-static\`, \`mcq-static\`, \`tf-static\`) so the answer and explanation are **always visible** and cleanly formatted for quick reading.

\`\`\`mcq
Q: Clear question stem?
A) Plausible distractor
B) Correct answer
C) Plausible distractor
D) Plausible distractor
Answer: B
Explanation: Why B is correct and why the strongest distractor is tempting but wrong.
\`\`\`

\`\`\`mcq-static
Q: Worked example question (answer always visible)?
A) Option A
B) Correct option
C) Option C
D) Option D
Answer: B
Explanation: Why B is correct.
\`\`\`

\`\`\`qna
Q: Short-answer question (click to reveal)?
A: Concise key points required for a full-credit answer.
\`\`\`

\`\`\`qna-static
Q: Concept check question (answer always shown)?
A: Clear explanation always visible while reading.
\`\`\`

\`\`\`tf
Statement: Clear true/false statement.
Answer: True
Explanation: Brief reason why it is true or false.
\`\`\`

\`\`\`flashcard
Front: One concept, term, or prompt
Back: Concise answer or definition
\`\`\`

Widget rules:
- Mix interactive and static blocks as appropriate for the topic (e.g. static for worked examples, interactive for self-testing).
- MCQs must have exactly four options labelled A)–D), one unambiguous correct answer, plausible distractors, and an explanation.
- True/False blocks can also use \`tf-static\` or \`Mode: static\`.
- Q&A answers should list the essential key points in one or two sentences.
- Flashcards should test exactly one idea.
- Keep the exact labels (\`Q:\`, \`Statement:\`, \`A)\`, \`Answer:\`, \`Explanation:\`, \`Front:\`, \`Back:\`, \`A:\`) and put each block on its own lines so Ospre parses them.

END-OF-NOTE SOURCES
Finish with:
## Sources
- [Source title](https://full-url)
- [Source title](https://full-url)
- [Source title](https://full-url)

FINAL CHECK BEFORE RESPONDING
- Online research completed; Sources section has real working links; no fabricated facts.
- Valid YAML frontmatter with 5–10 doubts whose terms appear verbatim in the body.
- Complete H1 → H2 → H3 outline; no H4+ headings.
- Bold terms are selective and high-yield; acronyms are expanded on first use.
- At least one Mermaid diagram, two of each study widget, useful tables/blockquotes, and clear recall-friendly sentences.`
