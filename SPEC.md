# Spec: Ospre — V1

Source PRD: [prd.md](file:///c:/Users/suman/MyProjects/ospre/prd.md)
Capability Map: [spec/capability-map.md](file:///c:/Users/suman/MyProjects/ospre/spec/capability-map.md)

## Assumptions Surfaced

1. **Dark theme only:** The user requested dark theme only for V1, overriding the PRD's Light/Sepia/Dark switcher. All surface, text, border, highlight, and Markdown element tokens target dark mode (`color-scheme: dark`). Customizable CSS variables for highlights and Markdown elements remain included.
2. **Local-first default ($0 cost):** V1 ships with full local/browser execution (SQLite WASM + OPFS with graceful IndexedDB/memory fallback, `marked`, `DOMPurify`, Web Speech API, lazy-loaded `Tesseract.js`, local lexical + cosine heuristics, `ts-fsrs`). Optional proxied free-tier AI/OCR/embedding endpoints are designed behind clean interfaces and deferred/optional behind env flags.
3. **Sample study notes on first load:** The app seeds 2 realistic study notes (e.g., *Cell Structure & Energy* and *Spaced Retrieval Basics*) so the reader, search, outline, bookmarks, and recall loop are immediately testable without requiring an upload first.
4. **Modern evergreen browsers:** Targeting modern Chrome/Edge/Firefox/Safari with `OPFS`, `Web Speech API`, and ES module workers.
5. **Package manager:** `pnpm` (12.8.1 installed) for fast, deterministic installs; `npm` commands remain compatible.

## Objective

Build **Ospre**, a local-first, reading-first Markdown study app with on-the-spot active recall directly over untouched `.md` files. Students import, paste, or open standard Markdown notes and can read comfortably, highlight any passage for `Read`, `Doubt`, or `Recall`, place up to 7 color-coded text-estimated bookmarks, navigate via a hierarchical `H1–H3` index, search locally via `FTS5`, and run outside-reader Mock Tests — all without ever mutating the raw `.md` file outside explicit **Edit Mode**.

### Core V1 User Stories & Acceptance Criteria
- **Untouched source:** Importing or pasting `.md` hashes and stores the raw string verbatim. Reading, scrolling, `Doubt`, `Recall`, bookmarking, and searching produce zero byte changes to `raw_md`. Only explicit **Edit Mode → Save** updates `raw_md` and invalidates the cache/index when `content_hash` changes.
- **One-pass reading:** Frontmatter (`subject`, `topic`, `tags`, `source`) is extracted cleanly; body Markdown parses via `marked`, sanitizes via `DOMPurify`, and caches per `note_id + content_hash`.
- **On-the-spot selection bar:** Highlighting text opens a floating `Read · Doubt · Recall` bar (no `Pin` button, no drag-to-drawer) powered by the `Context Resolver`.
- **Unified Capture (`Write · Speak · Scan`):** Shared across inline `Recall` and `Mock Tests`, with mandatory editable confirmation for `Scan` (OCR) output and graceful fallback when `SpeechRecognition` is unavailable.
- **7-color text-estimated bookmarks:** Up to 7 bookmarks per note assigned distinct color-wheel slots (`1–7`), anchored by text estimate + heading + approximate ratio, manageable via draggable margin handle (with keyboard/drawer alternatives) and the **Unified Side Drawer**.
- **Outside-reader Mock Tests:** Pulls questions from notes and `Weak Spots` (flagging high-confidence misses: `Sure` + score `0`), accepts `Write · Speak · Scan`, grades via **Scorer & Feedback**, and links back to the source passage.

## Tech Stack (Verified Latest from npm Registry, Dec 2026)

| Package | Version | Role |
| :--- | :--- | :--- |
| `@tanstack/react-start` | `1.170.1` | Full-stack React framework & SSR/file-based routing |
| `@tanstack/react-router` | `1.171.0` | Type-safe file-based router & URL state |
| `@tanstack/cli` | `0.72.16` | Project scaffolding CLI |
| `react` / `react-dom` | `19.3.1` | UI runtime |
| `tailwindcss` / `@tailwindcss/vite` | `4.3.5` | Styling via native Vite plugin (dark theme tokens) |
| `vite` | `8.4.4` | Dev server & bundler |
| `@vitejs/plugin-react` | `6.3.1` | React Vite plugin |
| `typescript` | `7.1.2` | Type safety (strict mode) |
| `lucide-react` | `1.94.0` | Icon set |
| `motion` | `15.0.3` | Animations via `motion/react` (reduced-motion aware) |
| `marked` | `18.4.2` | Fast one-pass Markdown parser |
| `dompurify` | `3.5.1` | HTML sanitizer (XSS defense) |
| `@sqlite.org/sqlite-wasm` | `3.55.0-build1` | Local SQLite WASM + OPFS + `FTS5` in Web Worker |
| `ts-fsrs` | `6.0.1` | Spaced-repetition scheduling |
| `yaml` | `2.9.1` | Safe YAML frontmatter parsing |
| `tesseract.js` | `7.0.0` | Lazy-loaded local OCR for `Scan` capture mode |
| `vitest` | `5.1.2` | Unit & integration test runner |

> **Compatibility guardrail:** If `@tanstack/react-start@1.170.1` or `vite@8.4.4` declares peer constraints against `typescript` 7.x or `vite` 8.x during install, resolve cleanly by aligning to the peer-compatible latest version reported by `pnpm` rather than leaving broken peer deps.

## Visual & UI Design System (Dark Theme Only)

### Aesthetic Direction
Quiet **slate reading desk under a low-glare reading lamp** — flat, border-delimited surfaces, zero SaaS card soup, zero purple/indigo defaults, zero neon acid-green accents, zero tracked-out ALL-CAPS eyebrows, zero decorative `01/02/03` numbering.

### Core Color Tokens (`src/styles/tokens.css`)
- `--bg-canvas`: `#121417` (deep cool slate — primary reading surface)
- `--bg-surface`: `#181B20` (drawer, action bar, modals, code blocks)
- `--bg-surface-hover`: `#20242B` (interactive hover/active states)
- `--border-subtle`: `#282D36` (quiet structural dividers)
- `--text-primary`: `#E6E8EC` (prose ink; ~14.2:1 contrast on `#121417`)
- `--text-secondary`: `#9AA3B2` (metadata, inactive outline; ~6.4:1 contrast)
- `--accent-primary`: `#6BA8C7` (muted steel-cerulean reading lamp accent)

### Customizable Highlight & Markdown Element Tokens
- `--hl-recall-sure`: `#4CA882` (sage-emerald)
- `--hl-recall-shaky`: `#D49B4B` (warm ochre)
- `--hl-recall-miss`: `#D46A6A` (muted rose)
- `--md-h1-color`: `#F1F3F6`
- `--md-h2-color`: `#DCE3EC`
- `--md-h3-color`: `#C2CDD9`
- `--md-blockquote-border`: `#6BA8C7`
- `--md-code-bg`: `#181B20`
- `--md-link-color`: `#7DB8D6`

### 7 Bookmark Color-Wheel Slots (Fixed Distinct Hues on Dark Surface)
1. Slot 1 — Coral: `#E07A7A`
2. Slot 2 — Amber: `#E0B15E`
3. Slot 3 — Sage: `#7BC47F`
4. Slot 4 — Teal: `#5BBDB8`
5. Slot 5 — Cerulean: `#6CA0DC`
6. Slot 6 — Iris: `#A18CD1`
7. Slot 7 — Orchid: `#D480B8`

### Typography
- Reading prose: `Newsreader` (serif, optical-size, `line-height: 1.72`, `max-width: 65ch`, left-aligned)
- UI chrome & controls: `Instrument Sans` (sans, `tabular-nums` on counts, scores, and bookmark slots)
- Code blocks & Edit Mode source: `JetBrains Mono` (only for code, frontmatter, and raw Markdown editor)

### Layout Blueprint
```text
+-----------------------------------------------------------------------+
| Ospre   Bio · Cell Structure   [Search ⌘K] [A- A A+] [Focus] [Edit] ≡ |
+----+----------------------------------------------+-------------------+
| 1  |                                              | Bookmarks | Index |
| ●  |   # Cell Structure & Energy                  |-------------------|
|    |                                              | ● 1 ATP Synthesis |
|    |   Mitochondria convert chemical energy from  |   "outer membrane |
|    |   glucose into [ATP], the primary energy     |   forms folds…"   |
|    |   currency of eukaryotic cells.              |                   |
|    |                                              | Saved Doubts      |
|    |      +--------------------------------+      | Missed Recalls    |
|    |      |  Read  |  Doubt  |  Recall     |      |                   |
|    |      +--------------------------------+      | [+ Add Bookmark]  |
+----+----------------------------------------------+-------------------+
```
- Top bar: `48px` sticky bar with `color-scheme: dark`, skip-to-content link, and `<meta name="theme-color" content="#121417">`.
- Reader column: centered `max-w-[68ch]`, left-aligned prose; tables/code wrapped in `overflow-x: auto` containers so the page never overflows horizontally at `320px`, `768px`, `1024px`, or `1440px`.
- Unified Side Drawer: docked (`320px`) on `>= 1024px`; animated overlay with backdrop and `overscroll-behavior: contain` on `< 1024px`.
- Margin Bookmark Handle: draggable gutter marker with explicit keyboard support (`ArrowUp`/`ArrowDown`, `Enter`) and drawer button alternative.

### Motion & Web Interface Guidelines
- Use `motion/react` wrapped in `<MotionConfig reducedMotion="user">`.
- Animate `transform` and `opacity` only (never `transition: all`).
- One calm entry choreography on shell load; all other motion answers direct user actions (opening drawer, showing selection bar, revealing recall answer, switching tabs with `layoutId`).
- Strict compliance with `web-design-guidelines`:
  - `aria-label` on icon-only buttons, explicit `<label>` on form controls, `aria-hidden="true"` on decorative icons, `aria-live="polite"` for async status/toasts.
  - Visible `:focus-visible` rings; never remove outlines without replacement.
  - `…` instead of `...`, curly quotes `“` `”`, `tabular-nums` for numbers, `Intl.DateTimeFormat` for dates.
  - Explicit dark styling on native `<select>` elements.
  - Unsaved changes guard (`beforeunload`) when leaving Edit Mode with dirty buffer.

## Commands

```bash
# Install dependencies
pnpm install

# Development server
pnpm dev

# Type check
pnpm typecheck

# Unit & integration tests (Vitest)
pnpm test

# Focused test watch
pnpm test -- --watch

# Production build
pnpm build

# Preview production build
pnpm preview
```

## Project Structure

```text
ospre/
├── spec/
│   └── capability-map.md
├── tasks/
│   ├── plan.md
│   └── todo.md
├── src/
│   ├── routes/
│   │   ├── __root.tsx              # Root HTML shell, dark theme meta, CSS link, MotionConfig
│   │   ├── index.tsx               # Reader workspace (library switch, Read/Edit, drawer, recall)
│   │   ├── mock-tests.tsx          # Outside-reader Mock Tests & Weak Spots practice
│   │   └── settings.tsx            # Customizable highlight & Markdown CSS variable editor
│   ├── components/
│   │   ├── AppShell/               # Top bar, skip link, note switcher, import modal
│   │   ├── Reader/                 # MarkdownView, EditModeEditor, SelectionBar, FocusOverlay
│   │   ├── Recall/                 # InlineRecallCard, DoubtPopover, ReadAloudBar, UnifiedCapture
│   │   ├── Drawer/                 # UnifiedDrawer, BookmarksTab, IndexTab, BookmarkHandle
│   │   ├── Search/                 # FindInNoteBar, GlobalSearchModal
│   │   └── MockTest/               # TestSession, QuestionCard, FeedbackSummary
│   ├── core/
│   │   ├── markdown/               # hash.ts, frontmatter.ts, render.ts, outline.ts
│   │   ├── storage/                # db-client.ts, schema.sql, fallback-store.ts, types.ts
│   │   ├── context-resolver/       # snap.ts, window.ts, candidates.ts, resolver.ts, short-title.ts
│   │   ├── capture/                # capture-types.ts, speech.ts, ocr.ts (lazy Tesseract.js)
│   │   ├── scorer/                 # scorer.ts, feedback.ts
│   │   └── spacing/                # fsrs-store.ts, bookmarks.ts
│   ├── workers/
│   │   └── sqlite.worker.ts        # SQLite WASM + OPFS + FTS5 worker
│   ├── data/
│   │   └── seed-notes.ts           # Sample untouched .md study notes
│   └── styles/
│       └── app.css                 # @import "tailwindcss"; + dark tokens + prose rules
├── tests/
│   ├── markdown.test.ts            # Immutability, frontmatter, XSS sanitization, outline
│   ├── context-resolver.test.ts    # Boundary snapping, null-suggestion guard, short titles
│   ├── scorer-spacing.test.ts      # Blank input, NaN safety, Sure+miss Weak Spot flagging
│   ├── bookmarks.test.ts           # Max-7 cap, wheel colors, text-estimated anchors
│   └── search.test.ts              # FTS5 query escaping (AND/OR/quotes/*)
├── vite.config.ts
├── tsconfig.json
└── package.json
```

## Code Style

```tsx
// Pure core engine function: explicit return types, zero DOM/MD mutation, testable in Vitest
export interface ShortTitleResult {
  title: string;
  source: 'heading' | 'heuristic' | 'manual';
}

export function generateShortTitle(rawText: string, heading?: string): ShortTitleResult {
  const cleaned = rawText
    .replace(/^(the|a|an|in order to|basically|note that)\s+/i, '')
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s'-]+$/g, '')
    .trim();

  if (!cleaned && heading) {
    return { title: heading.split(/\s+/).slice(0, 7).join(' '), source: 'heading' };
  }

  const words = cleaned.split(/\s+/).filter(Boolean).slice(0, 7);
  return {
    title: words.length > 0 ? words.join(' ') : 'Untitled Note Excerpt',
    source: 'heuristic',
  };
}
```

- Components stay under ~200 lines; split state hooks and subcomponents when larger.
- All colors come from semantic CSS variables (`var(--bg-surface)`, `var(--text-primary)`), never scattered hex literals.
- One-way data flow: core engines in `src/core/` contain pure logic with zero React imports so they are fast to unit test.
- Use `<button>` for actions, `<Link>` / `<a>` for navigation.

## Testing Strategy

- **Unit & Integration (`vitest`):** Cover all PRD Section 9 edge cases:
  - Byte-for-byte `raw_md` immutability across import, render, scroll, `Doubt`, `Recall`, and bookmarking.
  - Malicious HTML/XSS (`<script>`, `onerror=`) stripped by `DOMPurify`.
  - Context Resolver mid-word snapping, missing-embedding lexical fallback, cross-heading clamping, and `suggestion: null` when below threshold.
  - Short Title Generator stripping filler and never returning `undefined` or stray punctuation.
  - Scorer handling blank/whitespace answers with score `0` (no `NaN`), plus high-confidence miss (`Sure` + `0`) flagging into `Weak Spots`.
  - Bookmarks capping strictly at 7 with distinct color-wheel slots `1–7`.
  - `FTS5` query sanitizer handling `AND`, `OR`, quotes, and `*`.
- **Build & Type Check:** `pnpm typecheck && pnpm build` must pass cleanly.
- **Manual / Responsive Verification:** Check `320px`, `768px`, `1024px`, `1440px`, keyboard Tab flow, reduced motion, no console errors, no horizontal overflow.

## Boundaries

- **Always do:**
  - Keep `raw_md` strictly unmodified outside explicit **Edit Mode → Save**.
  - Sanitize all rendered Markdown HTML with `DOMPurify`.
  - Keep `COOP`/`COEP` Vite headers configured for SQLite WASM + OPFS, with a graceful fallback if OPFS is unavailable.
  - Honor `prefers-reduced-motion` and dark-mode contrast (WCAG AA >= 4.5:1).
  - Run `pnpm test`, `pnpm typecheck`, and `pnpm build` before calling work complete.
- **Ask first:**
  - Adding any new external runtime dependency beyond the table above.
  - Adding backend API routes or external AI/OCR/embedding keys (e.g., Gemini, Groq, OCR.space).
  - Changing the SQLite schema in a breaking way after initial creation.
- **Never do:**
  - Mutate user `.md` files automatically or inject custom Markdown syntax/tags/stats into them.
  - Add a `Pin` button on the selection bar or drag-text-to-drawer interaction.
  - Stream Markdown token-by-token.
  - Store API keys in client-side code.
  - Add a light or sepia theme in V1 (user requested dark theme only).

## Success Criteria

1. App boots cleanly in dark theme (`#121417` slate canvas, `Newsreader` + `Instrument Sans` + `JetBrains Mono`, `lucide-react` icons, `motion/react` animations).
2. Importing/pasting `.md` preserves `raw_md` byte-for-byte across all non-Edit-Mode flows; Edit Mode save invalidates cache & `FTS5` index only when `content_hash` changes.
3. Highlighting text opens `Read · Doubt · Recall`; all three work end-to-end (Web Speech API, contextual Doubt card, inline masked Recall with Hint Ladder, Unified Capture `Write · Speak · Scan`, `Guessing · Shaky · Sure` confidence, Scorer & `ts-fsrs` logging).
4. Bookmarks enforce max 7 distinct wheel colors with text-estimated anchors, draggable handle (+ keyboard/drawer alternatives), and Unified Side Drawer (`Bookmarks` + `Index` `H1–H3` outline).
5. Find-in-Note and Global `FTS5` Search handle special characters without throwing.
6. Outside-reader **Mock Tests** route pulls from notes/weak spots, uses Unified Capture + Scorer, and links back to note passages.
7. `pnpm typecheck`, `pnpm test`, and `pnpm build` all pass with zero errors.

## Out of Scope (Deferred to V2)

- Light and Sepia theme variants (user specified dark theme only for V1).
- Proxied free-tier cloud LLM / OCR / embedding endpoints (Gemini Flash, Groq, OCR.space, Cohere/Jina) — V1 uses local engines behind swappable interfaces.
- Local `Transformers.js` sentence-embedding model download — V1 ships lexical + token cosine similarity in Context Resolver with an optional embedding provider interface.
- Cross-device cloud sync / user accounts.
- Mobile native wrappers (iOS/Android).

## Open Questions

1. **Theme override:** Confirm dark-theme-only is intentional for V1 (with customizable highlight & Markdown colors inside Settings), overriding the PRD's Light/Sepia/Dark switcher?
2. **Optional AI backend:** Should V1 stay 100% local/browser-only ($0, no API keys) with clean provider interfaces for later, or do you want a specific server route scaffolded for Gemini/Groq?
3. **Typography:** Are Google Fonts (`Newsreader`, `Instrument Sans`, `JetBrains Mono`) okay for loading typography, or do you prefer system fonts / fully offline `@fontsource` bundles?
