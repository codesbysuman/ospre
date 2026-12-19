# Ospre

Ospre is a local-first, reading-first Markdown study app. It turns standard `.md` notes into a focused reader with on-the-spot active recall, highlights, bookmarks, local search, and mock tests. Your Markdown source stays untouched unless you explicitly edit it.

## Why Ospre

Most study tools treat notes as raw material for a cloud service. Ospre treats the Markdown file as the source of truth and keeps the study layer local:

- Read standard Markdown with YAML frontmatter.
- Select any passage and choose `Read`, `Doubt`, `Recall`, or `Highlight`.
- Store highlights, doubts, recall attempts, bookmarks, and search state locally.
- Never mutate the original `.md` during reading, highlighting, bookmarking, or recall.
- Work offline after the app loads.

## Features

- **Markdown reader**: one-pass `marked` rendering, `DOMPurify` sanitization, frontmatter parsing, hierarchical outline, find-in-note, focus/dim mode, and reader font scaling.
- **Selection actions**: a floating `Read · Doubt · Recall · Highlight` bar with a mobile-friendly context flow.
- **Doubt capture**: surrounding sentence, nearby bold terms, and current heading are resolved automatically.
- **Active recall**: mask a selected phrase, answer with text, speech, or scanned OCR text, check confidence, and review feedback.
- **Bookmarks**: up to seven color-coded, text-anchored bookmarks per note, with a draggable margin handle and drawer controls.
- **Local search**: SQLite `FTS5` full-text search across note titles, metadata, and bodies.
- **Mock tests**: generate practice questions outside the reader, answer in multiple input modes, and link results back to source passages.
- **Local storage**: SQLite WASM with OPFS, plus IndexedDB/memory fallback. Optional AI, OCR, and embedding integrations sit behind interfaces and environment flags.
- **Dark reading theme**: quiet slate surfaces, serif prose, and accessible contrast by default.

## Tech Stack

- React 19, TanStack Start, TanStack Router
- Vite 8, TypeScript 7, Tailwind CSS 4
- SQLite WASM, `ts-fsrs`, `marked`, `DOMPurify`, `yaml`
- `motion` for UI transitions
- `tesseract.js` for local OCR
- Cloudflare Workers for the production runtime

## Getting Started

Requirements: Node.js, `pnpm`, and a modern browser with OPFS and Web Speech API support.

```bash
pnpm install
pnpm dev
```

The app runs at `http://localhost:3000`.

## Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the Vite dev server on port 3000 |
| `pnpm build` | Build the production client and worker bundles |
| `pnpm preview` | Preview the production build |
| `pnpm typecheck` | Run `tsc --noEmit` |
| `pnpm test` | Run the Vitest suite once |
| `pnpm test:watch` | Run Vitest in watch mode |
| `pnpm deploy:dry` | Build and validate a Cloudflare deploy without uploading |
| `pnpm deploy` | Build and deploy to Cloudflare |
| `pnpm cf-typegen` | Generate Cloudflare worker types |

## Deployment

The app deploys to Cloudflare Workers with the `cf` CLI. Authentication is required before deploying:

```bash
pnpm exec cf auth login
pnpm deploy
```

For CI, set `CLOUDFLARE_API_TOKEN` instead of logging in interactively. The worker name and compatibility settings live in `cloudflare.config.ts`.

The production URL is `https://ospre.codesbysuman.workers.dev/`.

## Privacy

- Notes, highlights, bookmarks, doubts, and recall history are stored in the browser.
- The reader does not upload note content to a server.
- Optional AI/OCR features are local by default; any proxied integration must be explicitly configured.
- App routes and private note pages are marked `noindex`.

## Project Layout

```text
src/
  components/    UI for reader, drawer, recall, search, and app shell
  core/          Markdown, storage, search, context resolution, SEO, and study logic
  routes/        TanStack Start routes
  styles/        Theme tokens and prose styles
public/          Static SEO, icon, manifest, and sitemap assets
tests/           Vitest unit and integration tests
spec/            Capability map and supporting specs
```

See [SPEC.md](SPEC.md) and [prd.md](prd.md) for the full product and engineering specification.
