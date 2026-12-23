---
name: ospre-notes
description: Write top-notch, exam-ready Markdown study notes tailored to Ospre's exact rendering, highlighting, in-place Recall, clickable definitions, Mermaid diagrams, URL images, and interactive/static study widgets.
---

# Ospre Study Notes Skill

Use this skill whenever asked to write, rewrite, or improve a study note for **Ospre** (a local-first active-recall Markdown reader). Every rule below maps directly to how Ospre parses and renders Markdown so the student gets the best reading, recall, and review experience.

## 1. Before You Write (Research & Accuracy)

1. Research the topic using authoritative, current sources (peer-reviewed papers, official documentation, standard textbooks, or university course notes).
2. Cross-check key definitions, formulas, mechanisms, numbers, and acronyms across at least 2 independent sources. Never invent facts, stats, or URLs.
3. Put the primary source in frontmatter `source:` and end the note with a `## Sources` section containing real, clickable links (`[Title](https://...)`).
4. If a concept is debated or uncertain, say so explicitly.

## 2. How Each Feature Appears to the Student

| What you write in Markdown | What happens inside Ospre |
| :--- | :--- |
| YAML frontmatter (`subject`, `topic`, `tags`, `source`) | Organizes the note in the Library and displays subject/tag pills at the top of the reader. |
| `definitions:` entries in YAML frontmatter | Every matching word/phrase in the body gets a **dotted underline**. Clicking it opens the **Definition** panel (bottom sheet on mobile, floating card on desktop) with your explanation. |
| `#`, `##`, `###` headings | Builds the clickable **Index** navigation outline (only levels 1–3 are indexed; avoid `####`–`######`). HTML entities and `#` markers are cleaned automatically. |
| Short, self-contained paragraphs & lists | Makes **in-place Recall** work cleanly: when a student selects a phrase and clicks **Recall**, Ospre blurs that exact phrase in place inside the note while they answer by writing, speaking, or scanning. |
| `**bold key terms**` | Rendered as crisp, eye-calming emphasis (no harsh yellow box) so key terms stand out gently. |
| GFM tables (`| Col | Col |`) | Automatically wrapped in a thin-scrollbar horizontal scroll container on mobile. |
| Fenced code blocks | Automatically wrapped in a horizontal scroll container; syntax text is preserved verbatim. |
| ````mermaid```` fenced blocks | Lazy-loaded and rendered inline as SVG diagrams themed to Ospre's soft dark slate palette. |
| `![Caption](https://direct-image-url)` | Rendered centered, lazy-loaded (`loading="lazy"`, `referrerpolicy="no-referrer"`), max height `70svh`, with the alt text shown as a subtle caption underneath. |
| External links (`[Label](https://...)`) | Styled with a solid underline and automatically open in a new tab safely (`target="_blank" rel="noopener noreferrer"`). |
| `mcq` / `qna` / `tf` / `flashcard` blocks | Rendered as formatted cards inside the note. **Inline Markdown** (`**bold**`, `*italic*`, `` `code` ``) works inside questions, options, answers, and explanations. |

## 3. Required YAML Frontmatter

Start the file with exact YAML frontmatter (no extra wrapper code fence around the whole document):

```yaml
---
id: unique-kebab-id
title: Clear Human Title
subject: Subject Name
topic: Chapter or Topic Name
tags: [3-6, lowercase, tags]
source: Primary source name or URL
definitions:
  - term: Key Term 1
    answer: 1-2 sentence explanation focused on function, cause, or contrast.
  - term: Key Term 2
    answer: 1-2 sentence explanation anchored to this topic.
---
```

Rules:
- Use `definitions:` **only** (never `doubts:`).
- Include **5–10** high-yield terms students commonly confuse.
- Every `term` must appear **verbatim (case-insensitive)** in the note body so Ospre makes it clickable.
- Explain **why/how/contrast**, not just a dictionary synonym.

## 4. Structure & Writing Style

- Use **one `#` H1** for the note title, **`##` H2** for major sections, and **`###` H3** for subtopics. Do **not** use H4–H6 for structure.
- Write concise paragraphs (2–5 sentences) and scannable bullet lists.
- Use `**bold**` selectively (1–3 high-yield terms per paragraph, never whole sentences).
- On first use, expand acronyms: `**ATP** (adenosine triphosphate)`.
- Include explicit definition, contrast (`Unlike X, Y...`), and cause → effect sentences.
- Use `>` blockquotes for 1–2 high-yield rules, exam traps, or key distinctions.
- Use inline `` `code` `` for formulas, symbols, ions, and identifiers (e.g. `` `H+` ``, `` `O(n log n)` ``).
- Use `---` horizontal rules sparingly between major conceptual shifts.
- Keep sentences natural and clear so **Read Aloud** sounds smooth.
- **No raw HTML**, no custom tags, and no made-up syntax outside the blocks below.

## 5. Diagrams & Images

### Mermaid Diagrams
Include at least one ````mermaid```` block whenever a process, cycle, hierarchy, or comparison benefits from a visual.

```mermaid
flowchart LR
  A[Input] --> B[Process]
  B --> C[Output]
```

Keep labels short, quote labels containing parentheses/brackets (`id["Label (Detail)"]`), and avoid HTML tags inside labels.

### Images via URL
Only include direct, working `https://` image URLs (never search-page links or guessed URLs):

```markdown
![Short descriptive caption](https://example.com/diagram.png)
```

## 6. Study Blocks (Interactive & Static)

Always use these exact fenced blocks instead of plain-text Q&A/MCQs. Inline Markdown (`**bold**`, `*italic*`, `` `code` ``) is supported inside every field.

- **Interactive mode (default)**: hides answers/feedback until the student clicks.
- **Static mode**: use `-static` fence names (`mcq-static`, `qna-static`, `tf-static`) or add `Mode: static` inside the block so answers and explanations are **always visible** (ideal for worked examples).

### MCQ (Interactive)
```mcq
Q: Clear question stem?
A) Plausible distractor
B) Correct answer
C) Plausible distractor
D) Plausible distractor
Answer: B
Explanation: Why B is right and why the strongest distractor is wrong.
```

### MCQ (Static — Answer Always Shown)
```mcq-static
Q: Worked example question?
A) Option A
B) Correct option
C) Option C
D) Option D
Answer: B
Explanation: Concise reasoning always visible while reading.
```

### Q&A (Interactive — Click to Reveal)
```qna
Q: Short-answer question?
A: Essential key points in 1–2 sentences.
```

### Q&A (Static — Answer Always Shown)
```qna-static
Q: Key concept question?
A: Clear, always-visible explanation formatted cleanly inside a card.
```

### True / False (Interactive or `tf-static`)
```tf
Statement: Clear true/false statement.
Answer: True
Explanation: Brief reason why it is true or false.
```

### Flashcard (Flip to Reveal)
```flashcard
Front: One concept, term, or prompt
Back: Concise answer or definition
```

Widget rules:
- Keep exact labels (`Q:`, `Statement:`, `A)`, `Answer:`, `Explanation:`, `Front:`, `Back:`, `A:`).
- Each field must start on its own line.
- MCQs must have options `A)`–`D)`, one unambiguous `Answer:`, and a helpful `Explanation:`.
- Mix static blocks (worked examples) and interactive blocks (self-testing) naturally across sections.

## 7. Sources Section

End every note with:

```markdown
## Sources
- [Source title](https://full-url)
- [Source title](https://full-url)
- [Source title](https://full-url)
```

## 8. Final Quality Check

Before outputting the note, verify:
- [ ] Returned as **one clean Markdown document** (no surrounding commentary or wrapper fence).
- [ ] Valid YAML frontmatter with `id`, `title`, `subject`, `topic`, `tags`, `source`, and 5–10 `definitions:`.
- [ ] Every `definitions` term appears verbatim in the body text.
- [ ] Only `#`–`###` headings used; clean scannable outline.
- [ ] Selective `**bold**`, expanded acronyms, tables/blockquotes where helpful, smooth Read Aloud prose.
- [ ] At least one valid ````mermaid```` diagram when visual flow helps, and only real verified image/source URLs.
- [ ] Proper fenced study blocks (`mcq`, `mcq-static`, `qna`, `qna-static`, `tf`, `tf-static`, `flashcard`) with exact labels.
