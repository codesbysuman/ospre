import type { BookmarkSlot } from '~/core/spacing/bookmarks'
import type { ConfidenceLevel } from '~/core/scorer/scorer'

export interface NoteRecord {
  id: string
  title: string
  subject: string
  tags: string[]
  contentHash: string
  rawMd: string
  lastScrollAnchor: string
  openCount: number
  updatedAt: string
}

export interface BookmarkRecord {
  id: string
  noteId: string
  colorSlot: BookmarkSlot
  title: string
  customTitle: string | null
  anchorTextEstimate: string
  heading: string
  approxRatio: number
  createdAt: string
}

export interface StudyItemRecord {
  id: string
  noteId: string
  type: 'doubt' | 'recall_miss'
  title: string
  customTitle: string | null
  exactText: string
  heading: string
  noteContent: string
  createdAt: string
}

export interface RecallLogRecord {
  id: string
  noteId: string
  exactText: string
  heading: string
  inputMode: 'write' | 'speak' | 'scan'
  confidence: ConfidenceLevel
  score: number
  isHighConfidenceError: boolean
  nextReviewAt: string
  createdAt: string
}

export interface ReaderColorTokens {
  hlRecallSure: string
  hlRecallShaky: string
  hlRecallMiss: string
  mdH2Color: string
  mdBlockquoteBorder: string
  mdCodeBg: string
  mdLinkColor: string
}

export interface ReaderSettings {
  fontScale: number
  focusMode: boolean
  colors: ReaderColorTokens
}

export const DEFAULT_READER_COLORS: ReaderColorTokens = {
  hlRecallSure: '#4ca882',
  hlRecallShaky: '#d49b4b',
  hlRecallMiss: '#d46a6a',
  mdH2Color: '#dce3ec',
  mdBlockquoteBorder: '#73b5d4',
  mdCodeBg: '#181b20',
  mdLinkColor: '#86c8e8',
}

export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  fontScale: 1,
  focusMode: false,
  colors: { ...DEFAULT_READER_COLORS },
}

export interface HighlightRecord {
  id: string
  noteId: string
  exactText: string
  heading: string
  color: string
  createdAt: string
}

export interface SearchHit {
  noteId: string
  title: string
  subject: string
  snippet: string
}

export type StorageBackendKind = 'sqlite-opfs' | 'local-fallback'
