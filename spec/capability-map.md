# Capability Map: Ospre — V1

Ospre is a local-first, dark-theme-only Markdown study app built with TanStack Start, React, Tailwind CSS v4, TypeScript, `lucide-react`, and `motion`.

## Modules

| Module id | Responsibility | Depends on |
| :--- | :--- | :--- |
| `app-shell` | TanStack Start setup, dark-theme design tokens, typography, global CSS variables, root layout, `motion` reduced-motion config, responsive top bar & shell | — |
| `storage-index` | Untouched `.md` storage, SHA-256 `content_hash`, YAML frontmatter parsing, one-pass `marked` + `DOMPurify` cached rendering, SQLite WASM + OPFS Web Worker with `FTS5` search index (plus in-memory fallback when COOP/COEP or OPFS is unavailable) | `app-shell` |
| `reader-customization` | Read Mode (default) vs. explicit Edit Mode, scroll-anchor stability across resize/font/drawer changes, `A- / A / A+` font scaling, Focus/Dim mode, live CSS custom property editor (`--hl-recall-*`, `--md-*`) with Reset to Defaults | `storage-index` |
| `bookmarks-drawer` | Unified Side Drawer (`Bookmarks` tab & hierarchical `H1–H3` `Index` tab), max 7 bookmarks with distinct color-wheel slots, text-estimated anchoring, draggable margin bookmark handle with keyboard & drawer alternatives | `reader-customization` |
| `context-resolver` | Word-boundary snapping, local sentence/heading window extraction, candidate concept generation, lexical + optional embedding cosine similarity scoring for `"Did you mean…?"` suggestions, and Short Title / Label Generator (3–7 words + manual override) | `storage-index` |
| `selection-recall` | Floating `Read · Doubt · Recall` selection bar; `Read` via Web Speech API; `Doubt` (Short Meaning, In This Note, Ask Why?); inline `Recall` masking, Hint Ladder, Unified Capture (`Write · Speak · Scan`), `Guessing · Shaky · Sure` confidence check, Scorer & Feedback engine, and `ts-fsrs` spacing store | `context-resolver`, `bookmarks-drawer` |
| `search` | Instant Find-in-Note highlight-and-jump plus Global Search across titles, tags, frontmatter, and bodies via `FTS5` with special-character sanitization | `storage-index`, `reader-customization` |
| `mock-tests` | Outside-reader Mock Test view pulling from notes and `Weak Spots`, Unified Capture (`Write · Speak · Scan`), Scorer & Feedback grading, and jump-back links to note passages | `selection-recall`, `storage-index` |

## Build Order

```text
app-shell
  → storage-index
  → reader-customization, context-resolver
  → bookmarks-drawer, search
  → selection-recall
  → mock-tests
```

> **Note:** `SPEC.md` captures the unified V1 system contract with module-scoped acceptance criteria. Per-module delta specs can be split out if requirements diverge during V1 evolution.
