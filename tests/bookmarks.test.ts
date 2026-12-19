import { describe, expect, it } from 'vitest'
import {
  BOOKMARK_WHEEL_COLORS,
  clampRatio,
  findNextAvailableSlot,
  MAX_BOOKMARKS_PER_NOTE,
} from '../src/core/spacing/bookmarks'

describe('7-color bookmark slots', () => {
  it('defines 7 distinct color-wheel hex colors', () => {
    expect(BOOKMARK_WHEEL_COLORS).toHaveLength(MAX_BOOKMARKS_PER_NOTE)
    const uniqueHexes = new Set(BOOKMARK_WHEEL_COLORS.map((c) => c.hex))
    expect(uniqueHexes.size).toBe(7)
  })

  it('enforces the 7-bookmark cap strictly', () => {
    expect(findNextAvailableSlot([1, 2, 3])).toBe(4)
    expect(findNextAvailableSlot([1, 2, 4, 5, 6, 7])).toBe(3)
    expect(findNextAvailableSlot([1, 2, 3, 4, 5, 6, 7])).toBeNull()
  })

  it('clamps approximate ratios safely within [0, 1]', () => {
    expect(clampRatio(-0.5)).toBe(0)
    expect(clampRatio(1.8)).toBe(1)
    expect(clampRatio(Number.NaN)).toBe(0)
    expect(clampRatio(0.42)).toBe(0.42)
  })
})
