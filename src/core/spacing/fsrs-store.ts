import { createEmptyCard, fsrs, generatorParameters, Rating, type Card, type Grade } from 'ts-fsrs'
import type { ConfidenceLevel } from '~/core/scorer/scorer'

export interface ScheduledReview {
  card: Card
  nextReviewAt: string
  rating: Grade
  flagWeakSpot: boolean
}

const scheduler = fsrs(
  generatorParameters({
    enable_fuzz: false,
    maximum_interval: 180,
  }),
)

export function mapAttemptToRating(score: number, confidence: ConfidenceLevel): Grade {
  // High-confidence errors always schedule earliest via Again
  if (confidence === 'sure' && score < 50) return Rating.Again
  if (score < 40) return Rating.Again
  if (score < 70 || confidence === 'guessing') return Rating.Hard
  if (confidence === 'shaky' || score < 90) return Rating.Good
  return Rating.Easy
}

export function scheduleNextReview(
  score: number,
  confidence: ConfidenceLevel,
  previousCard?: Card,
  now: Date = new Date(),
): ScheduledReview {
  const baseCard = previousCard ?? createEmptyCard(now)
  const rating = mapAttemptToRating(score, confidence)
  const chosen = scheduler.next(baseCard, now, rating)
  const flagWeakSpot = rating === Rating.Again || (confidence === 'sure' && score < 50)

  return {
    card: chosen.card,
    nextReviewAt: chosen.card.due.toISOString(),
    rating,
    flagWeakSpot,
  }
}
