# Implementation Plan: Ospre — V1

Source spec: [SPEC.md](file:///c:/Users/suman/MyProjects/ospre/SPEC.md)
Capability map: [spec/capability-map.md](file:///c:/Users/suman/MyProjects/ospre/spec/capability-map.md)

## Overview

Build **Ospre** as a local-first, dark-theme-only TanStack Start application using vertical slices. Foundations (app shell, design tokens, storage worker, one-pass Markdown pipeline) land first, followed by reader comfort & Edit Mode, Context Resolver & short titles, Bookmarks & Unified Drawer, on-the-spot `Read · Doubt · Recall` with Unified Capture & `ts-fsrs`, Search, and Mock Tests.

## Architecture Decisions

- **Strict separation of core logic (`src/core/`) from UI (`src/components/`):** Keeps parsing, hashing, context resolving, scoring, FTS5 escaping, bookmark capping, and FSRS scheduling pure and fast to unit-test with Vitest.
- **SQLite WASM + OPFS Web Worker with graceful fallback:** Worker uses `@sqlite.org/sqlite-wasm` with `COOP`/`COEP` headers in Vite. If a browser context lacks OPFS or cross-origin isolation, `db-client.ts` falls back seamlessly to IndexedDB/in-memory persistence while preserving the identical query interface and surfacing a subtle status badge.
- **One-pass cached Markdown pipeline:** `content_hash` (SHA-256) keys cached rendered HTML and headings outline so theme/font/color CSS variable updates never trigger re-parsing.
- **Lazy-loaded heavy dependencies:** `tesseract.js` is dynamically imported only when a user opens the `Scan` capture tab so initial bundle stays fast.
- **URL-synced UI state:** Active note ID, drawer tab, and route (`/`, `/mock-tests`, `/settings`) reflect in URL/search params via TanStack Router.
- **Dark-theme-only design system:** All styling lives in CSS custom properties inside `src/styles/app.css` with Tailwind v4 `@theme` mapping. `color-scheme: dark` is set on `<html>`.

## Task List

Tasks are tracked in [tasks/todo.md](file:///c:/Users/suman/MyProjects/ospre/tasks/todo.md).

### Phase 1: Foundation & Storage (`app-shell`, `storage-index`)
- Task 1: Scaffold TanStack Start + Tailwind v4 + Vitest + dark-theme design tokens & root shell
- Task 2: Pure Markdown pipeline (SHA-256 hash, YAML frontmatter, `marked` + `DOMPurify`, `H1–H3` outline) + seed notes + unit tests
- Task 3: Storage & Index layer (`sqlite.worker.ts` with SQLite WASM + OPFS + `FTS5`, `db-client.ts` with graceful fallback, note import/paste UI)

### Checkpoint: Foundation
- `pnpm test`, `pnpm typecheck`, and `pnpm build` pass; dark shell renders seed notes and imports/pastes `.md` without mutating `raw_md`.

### Phase 2: Reader, Customization & Navigation (`reader-customization`, `bookmarks-drawer`, `search`)
- Task 4: Read Mode reader, explicit Edit Mode (with dirty guard & cache invalidation), scroll-anchor stability, `A- / A / A+`, Focus/Dim mode
- Task 5: Customizable highlight & Markdown CSS variable settings (`/settings`) with live preview & Reset to Defaults
- Task 6: Context Resolver (word-boundary snapping, local window, lexical cosine `"Did you mean…?"` engine) + Short Title Generator + unit tests
- Task 7: Bookmarks engine (max 7 distinct wheel colors, text-estimated anchors) + Unified Side Drawer (`Bookmarks` & `Index` `H1–H3` outline) + draggable margin handle with keyboard alternative
- Task 8: Find-in-Note highlight-and-jump + Global Search modal (`FTS5` sanitized queries) + unit tests

### Checkpoint: Reader & Navigation
- Full reading, editing, customizing, outline tracking, 7-color bookmarking, and search flows work across `320px–1440px` with zero horizontal page overflow.

### Phase 3: Active Recall & Outside-Reader Study (`selection-recall`, `mock-tests`)
- Task 9: Unified Capture (`Write · Speak · Scan` with lazy `Tesseract.js` OCR + editable confirm) + Scorer & Feedback engine + `ts-fsrs` spacing store + unit tests
- Task 10: Floating `Read · Doubt · Recall` selection bar + `Read` aloud (`speechSynthesis`) + `Doubt` popover (`Short Meaning`, `In This Note`, `Ask Why?`) + inline `Recall` masking, Hint Ladder & confidence check
- Task 11: Outside-reader Mock Tests route (`/mock-tests`) with `Weak Spots`, Unified Capture, Scorer feedback, jump-back links, and anti-rereading nudge

### Checkpoint: Complete
- All unit tests pass, `pnpm typecheck` and `pnpm build` succeed cleanly, UI reviewed against `web-design-guidelines`.

## Risks and Mitigations

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| Peer-dependency mismatch between `vite@8.4.4`, `typescript@7.1.2`, and `@tanstack/react-start@1.170.1` | High | Verify `pnpm install` peer resolution immediately in Task 1; pin to highest peer-compatible version if required and document exact resolved versions. |
| SQLite WASM + OPFS requires `COOP`/`COEP` headers (may break third-party fonts/resources if `require-corp`) | High | Use `Cross-Origin-Embedder-Policy: credentialless` or fallback store cleanly when OPFS is unavailable; test both modes. |
| Mobile `Web Speech API` / `SpeechRecognition` quirks | Med | Feature-detect both APIs; provide clean inline error/fallback messages to `Write` mode. |
| Large `Tesseract.js` WASM payload slowing initial load | Med | Dynamic `import('tesseract.js')` only inside `ocr.ts` when user clicks `Scan`. |
| Selection range breaking across split DOM nodes (`<strong>`, `<code>`) | Med | Build defensive range-to-text snapping inside `context-resolver/snap.ts` with dedicated edge-case unit tests. |

## Open Questions

See [SPEC.md](file:///c:/Users/suman/MyProjects/ospre/SPEC.md#open-questions) — awaiting approval before starting Task 1.
