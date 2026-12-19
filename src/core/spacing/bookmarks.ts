export type BookmarkSlot = 1 | 2 | 3 | 4 | 5 | 6 | 7

export const MAX_BOOKMARKS_PER_NOTE = 7

export interface BookmarkColorSpec {
  slot: BookmarkSlot
  name: string
  cssVar: string
  hex: string
}

export const BOOKMARK_WHEEL_COLORS: readonly BookmarkColorSpec[] = [
  { slot: 1, name: 'Coral', cssVar: 'var(--bm-slot-1)', hex: '#E07A7A' },
  { slot: 2, name: 'Amber', cssVar: 'var(--bm-slot-2)', hex: '#E0B15E' },
  { slot: 3, name: 'Sage', cssVar: 'var(--bm-slot-3)', hex: '#7BC47F' },
  { slot: 4, name: 'Teal', cssVar: 'var(--bm-slot-4)', hex: '#5BBDB8' },
  { slot: 5, name: 'Cerulean', cssVar: 'var(--bm-slot-5)', hex: '#6CA0DC' },
  { slot: 6, name: 'Iris', cssVar: 'var(--bm-slot-6)', hex: '#A18CD1' },
  { slot: 7, name: 'Orchid', cssVar: 'var(--bm-slot-7)', hex: '#D480B8' },
] as const

export function getBookmarkColor(slot: BookmarkSlot): BookmarkColorSpec {
  return BOOKMARK_WHEEL_COLORS[slot - 1] ?? BOOKMARK_WHEEL_COLORS[0]
}

export function findNextAvailableSlot(usedSlots: number[]): BookmarkSlot | null {
  const used = new Set(usedSlots)
  for (let slot = 1 as BookmarkSlot; slot <= MAX_BOOKMARKS_PER_NOTE; slot++) {
    if (!used.has(slot)) return slot as BookmarkSlot
  }
  return null
}

export function clampRatio(ratio: number): number {
  if (!Number.isFinite(ratio)) return 0
  return Math.max(0, Math.min(1, ratio))
}
