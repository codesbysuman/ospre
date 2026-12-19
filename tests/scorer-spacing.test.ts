import { describe, expect, it } from 'vitest'
import { scoreRecallAttempt } from '../src/core/scorer/scorer'
import { mapAttemptToRating, scheduleNextReview } from '../src/core/spacing/fsrs-store'
import { Rating } from 'ts-fsrs'

describe('scorer & fsrs spacing store', () => {
  it('scores blank or whitespace answers as 0 without NaN', () => {
    const res = scoreRecallAttempt('   ', 'proton-motive force', 'sure')
    expect(res.score).toBe(0)
    expect(Number.isNaN(res.score)).toBe(false)
    expect(res.verdict).toBe('miss')
    expect(res.isHighConfidenceError).toBe(true)
  })

  it('matches exact and mildly misspelled key terms', () => {
    const exact = scoreRecallAttempt('ATP synthase', 'ATP synthase', 'sure')
    expect(exact.score).toBe(100)
    expect(exact.verdict).toBe('sure')

    const partial = scoreRecallAttempt('criste expand surface', 'cristae expand surface area', 'shaky')
    expect(partial.score).toBeGreaterThanOrEqual(50)
    expect(partial.missing).toContain('area')
  })

  it('flags high-confidence misses into Weak Spots and schedules Rating.Again', () => {
    const rating = mapAttemptToRating(0, 'sure')
    expect(rating).toBe(Rating.Again)

    const scheduled = scheduleNextReview(0, 'sure')
    expect(scheduled.flagWeakSpot).toBe(true)
    expect(scheduled.rating).toBe(Rating.Again)
    expect(new Date(scheduled.nextReviewAt).getTime()).toBeGreaterThan(0)
  })
})
