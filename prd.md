# Product Requirements Document (PRD): **Ospre**

| Field | Detail |
| :--- | :--- |
| **Product Name** | **Ospre** |
| **Product Concept** | Local-first, reading-first Markdown study app with on-the-spot active recall |
| **Target Users** | Students importing, pasting, or reading study notes (AI-generated, class notes, textbooks) |
| **Core Formula** | Untouched `.md` file + SQLite/OPFS state & search + on-the-spot `Read · Doubt · Recall` + 7-color text-estimated bookmarks |
| **Platform Strategy** | Web app first (TanStack Start, React, Tailwind CSS, TypeScript), mobile-responsive |
| **Design Rule** | Single source of truth, clear module boundaries, no live Markdown streaming, no automated `.md` mutation |

---

## 1. Problem Statement & Opportunity

Students using existing study tools repeatedly run into the same friction points:
* **NotebookLM:** Silent skipping in large PDFs, inconsistent retrieval, shallow summaries.
* **Obsidian:** Clunky mobile UX, fragile plugin dependency for basics, rigid tables/search.
* **Notion:** Laggy UI, sluggish offline sync, feature bloat.
* **RemNote:** Mobile bugs, cluttered interface, aggressive upsell pop-ups.
* **Logseq:** Sync conflicts, data-loss fears, slowdown on large vaults.

**Opportunity:** Combine plain-text portability with distraction-free reading and evidence-based study loops (active retrieval, confidence checks, spacing) directly on top of unmodified `.md` files—with zero clutter, zero plugin setup, and fast local-first performance.

---

## 2. Product Goals & Non-Goals

### Goals
1. **Zero-Friction Reading:** Render standard `.md` files cleanly with responsive reflow, themes, customizable CSS styles, and hierarchical navigation.
2. **Active Recall on the Spot:** Turn any highlighted passage into an immediate `Read`, `Doubt`, or `Recall` interaction without leaving the reading screen.
3. **Untouched Source of Truth:** Never mutate user `.md` files during import, parsing, rendering, scrolling, recall, or bookmarking. Only the user can edit a `.md` file inside explicit **Edit Mode**.
4. **Reusable Core Engines:** Build modular engines (`Context Resolver` with nearby-text embeddings, `Scan` OCR, `Unified Capture`, `Scorer & Feedback`, `Short Title Generator`, `Storage & Index`, `Spacing Store`) shared across in-reader and outside-reader workflows.
5. **Cost-Safe Local-First Architecture:** Run core reading, storage, search, spacing, and baseline scoring locally in the browser; proxy optional AI/OCR/embedding API calls through a backend with caching and free-tier rate-limit guardrails.

### Non-Goals
* No background or automatic edits to `.md` files (no auto-inserted tags, markers, or study stats).
* No `Pin` button on the text selection bar and no text-dragging into a drawer.
* No custom Markdown syntax requirements (standard Markdown + optional YAML frontmatter only).
* No live token-by-token Markdown streaming (full-file load, parse once, cache).
* No plugin marketplace, forced gamification, or upsell pop-ups.

---

## 3. Core Modes & User-Facing Features

### 3.1 Read Mode (Default) & Explicit Edit Mode
* **Import / Load (Read-Only):** Import `.md` files or paste raw Markdown. The raw `.md` string is hashed and stored without mutation.
* **Edit Mode (Explicit Opt-In):** Toggling into **Edit Mode** opens the Markdown editor so the user can intentionally modify their `.md` source. All other features operate strictly in read-only mode over the file.

### 3.2 Native Markdown Reader & Customization
* **One-Pass Rendering Pipeline:** Compute `content_hash` → split YAML frontmatter (`subject`, `topic`, `tags`, `source`) → parse body Markdown (`marked` / `markdown-it`) → sanitize HTML (`DOMPurify`) → cache rendered HTML per `note_id + content_hash`.
* **Responsive Reflow & Scroll Stability:** Prose wraps smoothly across screen sizes; wide tables/code blocks scroll horizontally inside their own containers (`overflow-x: auto`). Reading position stays anchored to the visible section/block during resizes, font-size changes, or drawer toggles.
* **Reading Comfort & Settings:**
  * Light / Sepia / Dark themes with strong, accessible defaults.
  * Font size controls (`A-` / `A` / `A+`) and Focus / Dim mode.
  * **Customizable Highlight & Markdown Element Colors:** Driven by CSS custom properties (`--hl-recall-sure`, `--hl-recall-shaky`, `--hl-recall-miss`, `--md-h2-color`, `--md-blockquote-border`, `--md-code-bg`, etc.), with a live preview and **Reset to Defaults** button.

### 3.3 On-the-Spot Selection Bar (`Read · Doubt · Recall`)
Highlighting text inside a rendered note opens a compact floating action bar:
* **Read:** Aloud playback (`Web Speech API` / `speechSynthesis`) with play, pause, stop, and speed controls (with graceful handling for long text and mobile voice quirks).
* **Doubt:** Captures surrounding sentence/paragraph context and section heading automatically to display:
  * **Short Meaning** (plain language)
  * **In This Note** (how it applies to the current chapter)
  * Optional *"Ask Why?"* follow-up for elaborative interrogation.
* **Recall:**
  * Masks/blurs the selected phrase inline while keeping surrounding context visible.
  * Supports a **Hint Ladder** (first letter / word count / short clue).
  * Accepts **3 Unified Input Modes:** `Write` (inline box), `Speak` (Speech-to-Text), `Scan` (camera/image → OCR → editable text confirmation).
  * **Confidence Check:** User selects `Guessing · Shaky · Sure` before reveal.
  * Reveals original text, displays scored feedback (matched vs. missing points), and logs the attempt to the progress store.

### 3.4 Context Resolver (`Did You Mean...?` + Nearby-Text Embeddings)
Turns any raw user text selection into a clean, bounded, concept-aware context object before `Doubt`, `Recall`, or title generation runs:
1. **Boundary Snapping:** Snaps start/end offsets to clean word/token boundaries inside the rendered block so mid-word cuts become whole words.
2. **Local Window Extraction:** Extracts the enclosing sentence, immediate neighbor sentences, and nearest ancestor heading (`H1–H3`) from the rendered DOM/AST—without touching the `.md` file.
3. **Candidate Concept Generation:** Builds candidate spans from nearby text: snapped selection, multi-word noun/compound phrases around the selection, nearby bold terms/definitions, and section headings.
4. **Embedding & Similarity Scoring:** Embeds the selection (with immediate sentence context) and compares cosine similarity against candidate spans and cached note headings/key concepts (`note_id + content_hash` in SQLite). If a fuller nearby concept scores above a clear margin and encloses or completes the selection, attaches a `"Did you mean...?"` suggestion (`{ suggestedText, reason, confidence }`). Otherwise returns `suggestion: null`.
5. **Reused Across:** `Doubt` context grounding, `Recall` phrase expansion, `"Did you mean?"` UI chips, `Short Title Generator`, cross-note concept links, and `Mock Test` question-to-note linking.

### 3.5 Short Title / Label Generator
Generates concise, glanceable titles (roughly 3–7 words) with manual override support:
* Used for drawer items (bookmarks, saved doubts, missed recalls) and `"Did you mean?"` concept labels.
* Fast local heuristics first (heading/bold term extraction, stripping filler starters); optional fallback labeling during an existing AI context pass when text is complex.

### 3.6 Bookmarks (Draggable Handle + Drawer + 7 Wheel Colors) & Unified Drawer
* **Draggable Bookmark Handle:** A dedicated bookmark marker lets the user drag to a reading level to place or move a bookmark at that spot.
* **Drawer Bookmark Option (No Selected Text Needed):** Users can add or jump to bookmarks directly from the drawer anytime.
* **Text-Estimate Anchoring:** Anchors via estimated surrounding text and nearby block context (plus approximate relative position) rather than rigid line/pixel numbers, staying accurate as text reflows.
* **Max 7 Bookmarks with Distinct Wheel Colors:** Each note supports up to **7 bookmarks**, each assigned a significantly distinct hue spaced around the color wheel so checkpoints are distinguishable at a glance.
* **Unified Side Drawer:**
  * **Bookmarks Tab:** Lists active bookmarks (distinct wheel color, short title, estimated text preview) plus saved doubts and missed recalls, supporting one-tap jump-to-passage.
  * **Index Tab (Hierarchical Outline):** Collapsible tree from rendered headings (`H1` → `H2` → `H3`), handling skipped levels gracefully and highlighting the currently visible section while scrolling.
  * **Responsive Layout:** Overlays cleanly on mobile; docks or slides beside the reader on wider screens.

### 3.7 Search
* **Find-in-Note:** Instant highlight-and-jump search inside the active `.md` file.
* **Global Search:** Local full-text search across titles, tags, frontmatter, and note bodies via SQLite `FTS5`, optionally paired with semantic vector search over cached embeddings.

### 3.8 Outside-Reader Features
* **Mock Tests:** Pulls questions from notes/topics and weak spots, accepts answers via **Unified Capture (`Write · Speak · Scan`)**, grades via **Scorer & Feedback**, and links missed items back to the relevant note passage.
* **Reusable Scan (OCR) & Grading:** Converts photos of handwritten answers, equations, or printed notes into editable text first before passing them to `Recall`, `Mock Tests`, or `Doubt`.

---

## 4. Core Reusable Architecture & Modules

| Module | Single Responsibility | Where It Is Reused |
| :--- | :--- | :--- |
| **1. Storage & Index Layer** (`.md` + SQLite/OPFS) | Keeps `.md` files read-only outside Edit Mode; stores metadata, cached HTML/embeddings, `FTS5` index, bookmarks, recall logs, and settings (in a Web Worker) | Reader, Search, Unified Drawer, Edit Mode save, Mock Tests |
| **2. Context Resolver** (`Did You Mean?` + Embeddings) | Snaps boundaries, extracts nearby context/heading, scores candidate spans via embeddings, and suggests fuller concepts | `Doubt`, `Recall`, `"Did you mean?"` UI, Short Titles, Mock Test note-linking |
| **3. Short Title / Label Generator** | Generates concise, glanceable titles (with manual override support) | Drawer items, `"Did you mean?"` chips |
| **4. Unified Capture** (`Write · Speak · Scan`) | Converts typed text, voice (`STT`), or images (`OCR`) into `{ text, source, confidence }` with mandatory edit/confirm step for OCR | Inline `Recall`, `Mock Tests`, `Doubt` / answer check |
| **5. Scorer & Feedback Engine** | Compares student input vs. expected text/rubric (exact/fuzzy/keyword → optional semantic similarity → optional AI rubric) and returns `{ score, matched, missing, feedback }` | Inline `Recall`, `Mock Tests`, scanned handwritten answers |
| **6. Progress & Spacing Store** (`ts-fsrs` / SM-2) | Tracks scroll anchors, up to 7 color-coded text-estimated bookmarks, doubts, confidence ratings, and next review dates | Bookmarks, Weak Spots queue, spaced repetition, anti-rereading nudges |

---

## 5. End-to-End App Workflow

1. **Import / Load (Read-Only):** User imports `.md` files or pastes Markdown. Raw `.md` is hashed and stored unmodified; YAML frontmatter is parsed into metadata/tags; body Markdown is rendered to sanitized HTML and cached.
2. **Read & Navigate:** User reads in `Light / Sepia / Dark` with `A- / A / A+`, `Focus` mode, and custom CSS styling. The **Unified Drawer** exposes **Bookmarks** (up to 7 wheel-colored text-estimated bookmarks + study items) and **Index** (`H1–H3` outline). Scroll stays anchored across resizes and drawer toggles.
3. **Select & Resolve (`Read · Doubt · Recall`):** Highlighting text opens the action bar. **Context Resolver** snaps boundaries, extracts nearby context/heading, and optionally proposes `"Did you mean...?"`.
   * **Read:** Speaks the passage aloud.
   * **Doubt:** Explains meaning in the context of the current note + optional *"Why?"* follow-up.
   * **Recall:** Masks the phrase inline, offers hints, captures input via `Write · Speak · Scan`, logs `Guessing · Shaky · Sure` confidence, grades via **Scorer & Feedback**, and updates **Progress & Spacing**.
4. **Bookmarking:** User drags the bookmark handle to a reading level or adds/jumps from the drawer (max 7 per note, distinct wheel colors, text-estimated anchors).
5. **Explicit Edit Mode:** User toggles **Edit Mode** to edit `.md` source intentionally. Saving updates the note and re-runs cache/index invalidation only when content changes.
6. **Outside-Reader Study:** User runs **Mock Tests** drawn from notes/weak spots, submits answers via `Write · Speak · Scan`, reviews structured **Scorer & Feedback**, and jumps back to linked note passages.

---

## 6. High-Level Data Model

### Untouched `.md` File (Portable Source of Truth)
```yaml
---
id: bio-cell-04
subject: Biology
topic: Cell Structure
tags: [mitochondria, exam-prep]
source: llm-paste
---
```
Body contains pure standard Markdown only. No study state or UI markers are written into the file.

### App State Layer (Browser Storage → SQLite WASM + OPFS)
* **`notes`**: `id`, `title`, `subject`, `tags`, `content_hash`, `raw_md`, `last_scroll_anchor`, `updated_at`
* **`note_embeddings`**: `id`, `note_id`, `content_hash`, `chunk_type` (`heading` \| `paragraph` \| `concept`), `text_preview`, `vector`
* **`bookmarks`**: `id`, `note_id`, `color_slot` (`1`–`7` distinct wheel colors), `title`, `custom_title`, `anchor_text_estimate`, `heading`, `approx_ratio`, `created_at`
* **`study_items`**: `id`, `note_id`, `type` (`doubt` \| `recall_miss`), `title`, `custom_title`, `exact_text`, `heading`, `start_offset`, `end_offset`, `note_content`, `created_at`
* **`recall_logs`**: `id`, `note_id`, `exact_text`, `start_offset`, `end_offset`, `input_mode`, `confidence` (`guessing` \| `shaky` \| `sure`), `score`, `next_review_at`, `created_at`
* **`reader_settings`**: `theme`, `font_scale`, `focus_mode`, `highlight_colors`, `md_element_colors`
* **`notes_fts`**: Virtual `FTS5` index updated only when `content_hash` changes.

---

## 7. Local vs. Free-Tier API Strategy

| Capability | Local / Browser (Default, $0) | Optional Free-Tier Backend API (Proxied) |
| :--- | :--- | :--- |
| **Storage, Rendering & Search** | SQLite WASM + OPFS (`FTS5`), `marked`/`markdown-it`, `DOMPurify` | None required |
| **Read Aloud (`Read`)** | `Web Speech API` (`speechSynthesis`) | None required |
| **Speech-to-Text (`Speak`)** | `SpeechRecognition` / `webkitSpeechRecognition` (with typed fallback) | Optional cloud STT for unsupported browsers |
| **OCR (`Scan`)** | `Tesseract.js` (WASM) for clean printed text | Free-tier OCR/Vision API (e.g., **OCR.space** free tier or **Gemini Flash** free tier) for messy handwriting/math |
| **Embeddings (`Context Resolver`)** | `Transformers.js` (small local sentence-embedding model) | Free-tier embeddings API (e.g., **Gemini** / **Cohere** / **Jina** trial/free tiers) cached per `content_hash` |
| **`Doubt` & Rubric Grading** | Local keyword + fuzzy matcher for baseline recall feedback | Free-tier LLM API (**Gemini API** free tier, **Groq** free plan, or **Cloudflare Workers AI** free daily Neurons) with strict rate limits & max output tokens |

*All external API calls are proxied through a backend route (never raw client-side keys), rate-limited, and cached in SQLite so free tiers aren't exhausted.*

---

## 8. Study Psychology Guardrails

1. **Practice Testing (Testing Effect):** Inline `Recall` replaces passive rereading with active retrieval directly inside the paragraph.
2. **Metacognitive Calibration:** `Guessing · Shaky · Sure` flags high-confidence errors (`Sure` + missed) to prioritize them in `Weak Spots`.
3. **Distributed Practice:** `ts-fsrs` / SM-2 schedules missed or shaky items across expanding intervals.
4. **Elaborative Interrogation:** `Doubt` encourages asking *"Why?"* in context rather than memorizing isolated fragments.
5. **Anti-Rereading Nudge:** Prompts a quick recall check if a note is reopened repeatedly with zero recall attempts.

---

## 9. Testing Edge Cases for Implementation

* **Context Resolver & Embeddings:**
  * Mid-word or single-character selections snap cleanly to whole words without crashing on split DOM nodes.
  * When no nearby candidate exceeds the similarity threshold, return `suggestion: null` rather than forcing a bad guess.
  * Selections spanning two headings/sections constrain context attribution and avoid pulling unrelated sections.
  * Missing embeddings or very short notes fall back cleanly to lexical/sentence resolution.
* **Scan (OCR) & Unified Capture:**
  * Blurry, rotated, or low-light images warn on low confidence and keep the text box editable before submission.
  * Empty or symbol-only scans do not crash or submit blank answers silently.
  * Switching capture modes mid-attempt (`Speak` or `Scan` → edit in `Write`) preserves the final edited text and source label.
* **Scorer, Spacing & Short Title Generator:**
  * Blank or whitespace-only answers score `0` cleanly with actionable feedback (no `NaN` or division-by-zero errors).
  * High-confidence errors (`Sure` + score `0`) are flagged in `Weak Spots` and scheduled earlier.
  * Long or filler-heavy passages produce clean short titles without stray punctuation or `undefined`.
* **Reader, Bookmarks (Max 7), Edit Mode & Search:**
  * Attempting an 8th bookmark enforces the 7-bookmark cap cleanly while preserving the 7 distinct wheel colors.
  * Mobile resize, `A+` font scaling, and drawer open/close preserve scroll/bookmark anchors with no horizontal page overflow (tables/code scroll inside wrappers).
  * Byte-for-byte immutability check: raw `.md` remains identical across import, render, scroll, `Doubt`, `Recall`, and bookmark actions until edited and saved in **Edit Mode**.
  * Malicious HTML/XSS (`<script>`) and `FTS5` special characters (`AND`, `OR`, quotes, `*`) do not break rendering or search.

---

## 10. Non-Functional Requirements & Success Metrics

* **Performance:** Cache parsed HTML and embeddings per `note_id + content_hash`. Update theme/color customization via CSS variables without re-parsing Markdown. Lazy-load heavy dependencies (OCR, embedding models) only when triggered.
* **Security & Privacy:** Sanitize all rendered HTML; keep core reading, bookmarks, and local review scheduling offline-capable; warn against sending private/sensitive text to free-tier APIs.
* **Key Metrics:** Active Recall Ratio (sessions with ≥1 `Recall`), Time-to-Study (import → first `Recall` or bookmark), Weak-Spot Retention on spaced review, and `.md` Integrity (zero unintended file mutations outside Edit Mode).