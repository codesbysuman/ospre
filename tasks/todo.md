# Task Checklist: Ospre — V1

Source plan: [tasks/plan.md](file:///c:/Users/suman/MyProjects/ospre/tasks/plan.md)
Source spec: [SPEC.md](file:///c:/Users/suman/MyProjects/ospre/SPEC.md)

## Phase 1: Foundation & Storage

- [ ] Task 1: Scaffold TanStack Start, Tailwind CSS v4, Vitest, and dark-theme design shell
  - Acceptance:
    - Project configured with verified latest compatible versions of TanStack Start, React 19, Tailwind CSS v4, `lucide-react`, `motion`, TypeScript, and Vitest.
    - `src/styles/app.css` defines dark-theme tokens (`#121417` canvas, `#181B20` surface, `#E6E8EC` text, `#6BA8C7` accent, recall highlights, 7 bookmark wheel colors) with `color-scheme: dark`.
    - `src/routes/__root.tsx` includes skip link, `<meta name="theme-color" content="#121417">`, `<MotionConfig reducedMotion="user">`, and clean typography (`Newsreader`, `Instrument Sans`, `JetBrains Mono`).
  - Verify: `pnpm typecheck && pnpm build`
  - Dependencies: None
  - Files: `package.json`, `vite.config.ts`, `tsconfig.json`, `src/styles/app.css`, `src/routes/__root.tsx`
  - Scope: Medium (5 files)

- [ ] Task 2: Implement pure Markdown pipeline, seed notes, and immutability tests
  - Acceptance:
    - `hash.ts` computes deterministic SHA-256 `content_hash`.
    - `frontmatter.ts` extracts `subject`, `topic`, `tags`, `source` cleanly without altering `raw_md`.
    - `render.ts` runs one-pass `marked` + `DOMPurify` (stripping `<script>`, `onerror=`, `javascript:` URLs) and caches by `note_id + content_hash`.
    - `outline.ts` extracts hierarchical `H1–H3` headings handling skipped levels gracefully.
    - 2 realistic sample notes included in `src/data/seed-notes.ts`.
  - Verify: `pnpm test tests/markdown.test.ts`
  - Dependencies: Task 1
  - Files: `src/core/markdown/hash.ts`, `src/core/markdown/frontmatter.ts`, `src/core/markdown/render.ts`, `src/core/markdown/outline.ts`, `src/data/seed-notes.ts`, `tests/markdown.test.ts`
  - Scope: Medium (6 small files)

- [ ] Task 3: Build Storage & Index layer (`sqlite.worker.ts` + `db-client.ts`) and Note Import/Paste flow
  - Acceptance:
    - `sqlite.worker.ts` initializes `@sqlite.org/sqlite-wasm` OPFS schema (`notes`, `note_embeddings`, `bookmarks`, `study_items`, `recall_logs`, `reader_settings`, `notes_fts`).
    - `db-client.ts` exposes async typed methods and falls back cleanly to IndexedDB/in-memory store if OPFS/COOP/COEP is unavailable.
    - Import `.md` file or Paste Markdown modal creates a new note while preserving `raw_md` verbatim.
  - Verify: `pnpm typecheck && pnpm build` + manual check importing & pasting a note
  - Dependencies: Task 2
  - Files: `src/core/storage/types.ts`, `src/core/storage/db-client.ts`, `src/workers/sqlite.worker.ts`, `src/components/AppShell/ImportModal.tsx`, `src/components/AppShell/TopBar.tsx`
  - Scope: Medium (5 files)

### Checkpoint: Foundation
- [ ] `pnpm test`, `pnpm typecheck`, and `pnpm build` pass
- [ ] App boots in dark theme showing seeded notes and supports importing/pasting `.md` files
- [ ] Review with user before proceeding

## Phase 2: Reader, Customization & Navigation

- [ ] Task 4: Implement Read Mode reader, explicit Edit Mode, scroll stability, `A- / A / A+`, and Focus/Dim mode
  - Acceptance:
    - Default Read Mode renders cached sanitized HTML with `overflow-x: auto` wrappers for wide tables/code blocks.
    - Explicit Edit Mode toggles raw `.md` editor; Save updates `raw_md` and invalidates cache/index only when `content_hash` changes; `beforeunload` warns on unsaved edits.
    - `A- / A / A+` font scaling and Focus/Dim mode work without losing visible reading section anchor.
  - Verify: `pnpm typecheck && pnpm build` + manual check resizing & toggling font size/Edit Mode
  - Dependencies: Task 3
  - Files: `src/components/Reader/MarkdownView.tsx`, `src/components/Reader/EditModeEditor.tsx`, `src/components/Reader/useScrollAnchor.ts`, `src/routes/index.tsx`
  - Scope: Medium (4 files)

- [ ] Task 5: Build `/settings` live CSS variable customizer with Reset to Defaults
  - Acceptance:
    - Users can customize `--hl-recall-sure`, `--hl-recall-shaky`, `--hl-recall-miss`, `--md-h2-color`, `--md-blockquote-border`, `--md-code-bg`, and `--md-link-color` with live preview.
    - Settings persist in storage and apply immediately without re-parsing Markdown.
    - Reset to Defaults restores original dark palette tokens cleanly.
  - Verify: `pnpm typecheck && pnpm build` + manual check on `/settings`
  - Dependencies: Task 4
  - Files: `src/routes/settings.tsx`, `src/components/Reader/useReaderSettings.ts`
  - Scope: Small (2 files)

- [ ] Task 6: Implement Context Resolver (`Did you mean…?`) and Short Title Generator
  - Acceptance:
    - Word-boundary snapping turns mid-word or single-char selections into clean whole words without crashing on split DOM nodes.
    - Extracts enclosing sentence, neighbor sentences, and nearest ancestor heading (`H1–H3`) while clamping cross-heading selections.
    - Returns `suggestion: null` when no candidate exceeds threshold; falls back cleanly to lexical scoring when embeddings are absent.
    - Short Title Generator produces 3–7 word glanceable titles with filler stripped and never returns `undefined`.
  - Verify: `pnpm test tests/context-resolver.test.ts`
  - Dependencies: Task 2
  - Files: `src/core/context-resolver/snap.ts`, `src/core/context-resolver/resolver.ts`, `src/core/context-resolver/short-title.ts`, `tests/context-resolver.test.ts`
  - Scope: Medium (4 files)

- [ ] Task 7: Build 7-color Bookmarks engine, Unified Side Drawer, and draggable margin handle
  - Acceptance:
    - Enforces max 7 bookmarks per note with distinct color-wheel slots `1–7`.
    - Anchors via estimated surrounding text + heading + approximate ratio (reflow-safe).
    - Unified Side Drawer provides `Bookmarks` tab (bookmarks, saved doubts, missed recalls, inline custom title edit) and `Index` tab (collapsible `H1–H3` outline highlighting visible section).
    - Draggable margin Bookmark Handle supports pointer drag + keyboard (`ArrowUp`/`ArrowDown`, `Enter`) + drawer button alternative.
    - Responsive: docked on desktop (`>= 1024px`), animated overlay with `overscroll-behavior: contain` on mobile.
  - Verify: `pnpm test tests/bookmarks.test.ts && pnpm typecheck && pnpm build`
  - Dependencies: Task 4, Task 6
  - Files: `src/core/spacing/bookmarks.ts`, `src/components/Drawer/UnifiedDrawer.tsx`, `src/components/Drawer/BookmarksTab.tsx`, `src/components/Drawer/IndexTab.tsx`, `src/components/Drawer/BookmarkHandle.tsx`, `tests/bookmarks.test.ts`
  - Scope: Medium (5-6 files)

- [ ] Task 8: Implement Find-in-Note and Global Search (`FTS5` sanitized)
  - Acceptance:
    - Find-in-Note highlights matches inline inside active note with next/prev jump and count (`tabular-nums`).
    - Global Search modal (`⌘ K` / `Ctrl+K`) queries across titles, tags, frontmatter, and bodies via sanitized `FTS5` (handling `AND`, `OR`, quotes, `*` safely).
  - Verify: `pnpm test tests/search.test.ts && pnpm typecheck && pnpm build`
  - Dependencies: Task 3, Task 4
  - Files: `src/core/storage/search-sanitize.ts`, `src/components/Search/FindInNoteBar.tsx`, `src/components/Search/GlobalSearchModal.tsx`, `tests/search.test.ts`
  - Scope: Medium (4 files)

### Checkpoint: Reader & Navigation
- [ ] All unit tests pass; app builds clean
- [ ] Verified responsive layout at `320px`, `768px`, `1024px`, `1440px` with zero horizontal overflow
- [ ] Review with user before proceeding

## Phase 3: Active Recall & Outside-Reader Study

- [ ] Task 9: Implement Unified Capture (`Write · Speak · Scan`), Scorer & Feedback, and `ts-fsrs` spacing store
  - Acceptance:
    - Unified Capture returns `{ text, source, confidence }`; `Speak` wraps `SpeechRecognition` with graceful fallback; `Scan` lazy-loads `Tesseract.js` with low-confidence warning and mandatory editable confirmation.
    - Scorer handles blank/whitespace inputs with score `0` (zero `NaN`), returns `{ score, matched, missing, feedback }`.
    - `ts-fsrs` store flags high-confidence misses (`Sure` + `0`) into `Weak Spots` and schedules earlier reviews.
  - Verify: `pnpm test tests/scorer-spacing.test.ts`
  - Dependencies: Task 3
  - Files: `src/core/capture/speech.ts`, `src/core/capture/ocr.ts`, `src/core/scorer/scorer.ts`, `src/core/spacing/fsrs-store.ts`, `tests/scorer-spacing.test.ts`
  - Scope: Medium (5 files)

- [ ] Task 10: Build floating `Read · Doubt · Recall` selection bar and in-reader flows
  - Acceptance:
    - Highlighting text opens animated `motion/react` floating action bar (`Read · Doubt · Recall`, no `Pin` button) with `"Did you mean…?"` chip when Context Resolver suggests a fuller concept.
    - `Read` controls `speechSynthesis` (play, pause, stop, speed).
    - `Doubt` shows `Short Meaning`, `In This Note`, optional `Ask Why?`, and Save to Drawer.
    - `Recall` masks selected phrase inline, provides Hint Ladder (first letter / word count / short clue), embeds Unified Capture, captures `Guessing · Shaky · Sure` confidence, reveals & scores, and logs to `ts-fsrs`.
  - Verify: `pnpm typecheck && pnpm build` + manual E2E pass on a seeded note
  - Dependencies: Task 6, Task 7, Task 9
  - Files: `src/components/Reader/SelectionBar.tsx`, `src/components/Recall/ReadAloudBar.tsx`, `src/components/Recall/DoubtPopover.tsx`, `src/components/Recall/InlineRecallCard.tsx`, `src/components/Recall/UnifiedCapture.tsx`
  - Scope: Medium (5 files)

- [ ] Task 11: Build outside-reader Mock Tests route (`/mock-tests`) and anti-rereading nudge
  - Acceptance:
    - Generates mock test prompts from notes and `Weak Spots`, prioritizing high-confidence misses and overdue FSRS items.
    - Reuses Unified Capture (`Write · Speak · Scan`) and Scorer & Feedback engine.
    - Displays passage jump-back links opening the exact note & heading on `/`.
    - Reader shows a quiet anti-rereading nudge if a note is reopened repeatedly with zero recall attempts.
  - Verify: `pnpm test && pnpm typecheck && pnpm build`
  - Dependencies: Task 9, Task 10
  - Files: `src/routes/mock-tests.tsx`, `src/components/MockTest/TestSession.tsx`, `src/components/MockTest/FeedbackSummary.tsx`, `src/components/Reader/AntiRereadNudge.tsx`
  - Scope: Medium (4 files)

### Checkpoint: Complete
- [ ] All unit tests pass (`pnpm test`)
- [ ] `pnpm typecheck` and `pnpm build` succeed cleanly
- [ ] Final audit against `web-design-guidelines` (ARIA, focus rings, reduced motion, typography, dark theme contrast)
