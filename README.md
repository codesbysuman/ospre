# Ospre 


[![Live](https://img.shields.io/badge/Visit_Site-blue?style=for-the-badge)](https://ospre.codesbysuman.workers.dev)

**Link:** [https://ospre.codesbysuman.workers.dev](https://ospre.codesbysuman.workers.dev)

A local-first active-recall Markdown reader. Import or paste your study notes, highlight passages with W3C Web Annotation anchoring, place color-coded margin bookmarks, blur phrases in place for Recall (write, speak, or scan with local OCR), and interact with embedded study blocks — all stored privately in your browser.

## Features

- **Local-First Library (`/home`)**: Import `.md` files or paste Markdown directly, filter by subject or tag, delete notes with a confirmation dialog, and search across notes. Notes, highlights, bookmarks, and recall logs stay in the browser (SQLite WASM / local fallback).
- **Eye-Calming Reader (`/note/$noteId`)**: Soft dark slate palette with customizable font scale, Focus/Dim mode, section outline sidebar, and global search (`Cmd/Ctrl + K`).
- **W3C Web Annotation Highlighting**: Built on `dom-anchor-text-position` and `dom-anchor-text-quote` (`diff-match-patch` fallback) for exact multi-line, multi-bullet, heading, inline-formatted, and duplicate-word highlights without mutating your Markdown source.
- **Draggable Margin Bookmarks**: Up to 7 color-coded ribbon bookmarks that anchor to text blocks and work smoothly on both desktop and mobile touch.
- **In-Place Active Recall**: Select any phrase and choose **Recall** to blur it directly inside the note while answering via **Write**, **Speak** (Web Speech API), or **Scan** (local Tesseract.js OCR). Includes progressive hints, confidence rating, matched/missed keyword pills, FSRS review scheduling, and instant retry.
- **Clickable Frontmatter Definitions**: Define key terms in YAML frontmatter under `definitions:` to wrap them as clickable dotted-underline terms with an inline definition popover.
- **Rich Markdown Rendering**:
  - Inline **Mermaid** diagrams (lazy-loaded with the eye-calming slate theme).
  - Properly formatted external links (open in new tab) and lazy-loaded **URL images** with captions.
  - Auto-scrolling GFM tables and fenced code blocks.
  - Interactive & static study blocks: `mcq`, `mcq-static`, `qna`, `qna-static`, `tf` / `truefalse`, `tf-static`, and `flashcard`.
- **Read Aloud**: Listen to any selected passage using browser text-to-speech.
- **Downloadable AI Notes Skill**: Download `SKILL.md` (`/ospre-notes-skill.md`) directly from the landing page or Import modal so any AI can generate notes tailored to Ospre's exact rendering and study blocks.
- **Responsive Popups**: Uses bottom sheets on mobile and centered modal dialogs on desktop (`ResponsiveDialog`), with the browser's default context menu disabled outside form fields for a cleaner reading experience.

## Tech Stack

- **Framework**: TanStack Start / TanStack Router, React 19, Vite 8
- **Styling**: Tailwind CSS v4, Motion
- **Markdown**: `marked`, `dompurify`, `yaml`, `mermaid`
- **Highlighting**: `dom-anchor-text-position`, `dom-anchor-text-quote`
- **Storage & Search**: `@sqlite.org/sqlite-wasm` (OPFS worker + local fallback)
- **Active Recall**: `ts-fsrs`, Web Speech API, `tesseract.js`
- **Deployment**: Cloudflare Workers (`cf deploy`)

## Development

```bash
pnpm install
pnpm dev          # Start dev server on http://localhost:3000
pnpm typecheck    # Run TypeScript check
pnpm test         # Run Vitest unit tests
pnpm build        # Build for production
pnpm deploy       # Build and deploy to Cloudflare Workers
```
