---
name: ospre-notes
description: Write clear, well-structured Markdown study notes tailored to Ospre's rendering, in-place Recall, clickable definitions, Mermaid diagrams, URL images, and interactive or static study blocks.
---

# Ospre Study Notes Skill

Use this skill when writing, structuring, or improving Markdown notes for **Ospre** (a local-first active-recall reader). Adapt depth, length, and widgets to match the user's topic and source material.

## 1. Grounding & Accuracy

- **When the user provides material** (lecture slides, text, code, or a rough draft): stay faithful to their content and only supplement or verify details where helpful.
- **When writing from a topic prompt**: verify key facts, formulas, and mechanisms from authoritative sources when available. If a point is uncertain or debated, note it clearly.
- Include a `## Sources` section with real, clickable Markdown links (`[Title](https://...)`) whenever external sources were used.

## 2. How Ospre Renders Your Markdown

| Markdown feature | How it appears in Ospre |
| :--- | :--- |
| YAML frontmatter (`title`, `subject`, `topic`, `tags`, `source`) | Organizes notes in the Library and shows subject/tag pills above the note. |
| `definitions:` in YAML frontmatter | Matching terms in the body get a dotted underline; tapping opens a **Definition** popup. |
| `#`, `##`, `###` headings | Builds the clickable **Index** outline (levels 1–3 are indexed). |
| Clear, self-contained phrasing | Makes **in-place Recall** smooth when a student selects and blurs a key phrase. |
| `**bold**` | Crisp emphasis for key terms in body prose. |
| GFM tables (`\| Col \| Col \|`) | Auto-wrapped in horizontal scroll containers on mobile. |
| Fenced code blocks | Preserved verbatim in horizontal scroll containers. |
| ````mermaid```` blocks | Rendered inline as dark-slate SVG diagrams. |
| `![Caption](https://image-url)` | Centered, lazy-loaded image with the alt text shown as a caption underneath. |
| Links (`[Text](https://...)`) | Underlined links that open safely in a new tab. |
| `mcq`, `qna`, `tf`, `flashcard` blocks | Rendered as styled study cards; inline Markdown (`**bold**`, `*italic*`, `` `code` ``) works inside every field. |

## 3. YAML Frontmatter

Start the note with YAML frontmatter (output the Markdown document directly):

```yaml
---
id: unique-kebab-id
title: Clear Human Title
subject: Subject Name
topic: Chapter or Topic Name
tags: [relevant, lowercase, tags]
source: Primary source name or URL
definitions:
  - term: Key Term
    answer: Concise explanation focused on meaning, role, or contrast.
---
```

Notes:
- Include `definitions:` for any terms worth a quick inline popup (skip or keep brief for short notes).
- Write each `term` so it appears verbatim (case-insensitive) in the note body.

## 4. Writing Style & Structure

- Use **one `#` title**, **`##` for main sections**, and **`###` for subtopics** so the Index stays clean and scannable.
- Keep paragraphs focused and readable, mixing short explanations, bullet lists, and tables as the topic suits.
- Use `**bold**` selectively on genuinely important terms, and expand acronyms on first use (e.g. `**ATP** (adenosine triphosphate)`).
- Use `>` blockquotes for key rules, takeaways, or common pitfalls.
- Use inline `` `code` `` for formulas, symbols, and identifiers.
- Stick to standard Markdown + the supported fenced blocks below so everything renders cleanly across devices.

## 5. Diagrams & Images (When Helpful)

### Mermaid Diagrams
Use ````mermaid```` when a flow, cycle, hierarchy, or comparison is clearer visually:

```mermaid
flowchart LR
  A[Input] --> B[Process]
  B --> C[Output]
```

Keep node labels concise and quote labels containing parentheses or brackets (`id["Label (Detail)"]`).

### Images via URL
Only include verified, direct `https://` image URLs:

```markdown
![Short descriptive caption](https://example.com/diagram.png)
```

## 6. Study Blocks (Use Where Practice Helps)

Embed these fenced blocks inside relevant sections instead of plain-text Q&A/MCQs. Inline Markdown (`**bold**`, `*italic*`, `` `code` ``) is supported in all fields.

- **Interactive (default):** hides answers/feedback until clicked.
- **Static:** use `-static` (`mcq-static`, `qna-static`, `tf-static`) or add `Mode: static` inside the block to keep answers **always visible** (great for worked examples).

```mcq
Q: Clear question stem?
A) Plausible option
B) Correct answer
C) Plausible option
D) Plausible option
Answer: B
Explanation: Why B is right and why the other options miss the mark.
```
*(2–4 options `A)`–`D)` are supported; `Answer:` takes the single letter.)*

```qna
Q: Short-answer question?
A: Concise 1–2 sentence answer.
```

```qna-static
Q: Worked-example or always-visible Q&A?
A: Clear explanation shown immediately without clicking.
```

```tf
Statement: Clear true/false statement.
Answer: True
Explanation: Brief reason why.
```

```flashcard
Front: Concept or prompt
Back: Concise answer or definition
```

Formatting tips:
- Start each label (`Q:`, `Statement:`, `A)`, `Answer:`, `Explanation:`, `Front:`, `Back:`, `A:`, `Mode:`) on its own line.
- Combine static blocks (worked examples) and interactive blocks (self-checks) naturally based on the note's length and purpose.
