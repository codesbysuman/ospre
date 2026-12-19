import { useEffect } from 'react'
import { Link } from '@tanstack/react-router'
import { motion } from 'motion/react'
import { Sparkles, X } from 'lucide-react'

interface AntiRereadNudgeProps {
  openCount: number
  recallCount: number
  onDismiss: () => void
}

/**
 * Quiet anti-rereading nudge:
 * - Mobile (< lg): inline at top of reading flow
 * - Desktop (>= lg): smooth bottom-right floating notification
 * - Auto-dismisses after 6 seconds.
 */
export function AntiRereadNudge({ openCount, recallCount, onDismiss }: AntiRereadNudgeProps) {
  const shouldShow = openCount >= 3 && recallCount === 0

  useEffect(() => {
    if (!shouldShow) return
    const timer = window.setTimeout(onDismiss, 6000)
    return () => window.clearTimeout(timer)
  }, [shouldShow, onDismiss])

  if (!shouldShow) return null

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="mx-auto mb-6 flex max-w-[65ch] items-start justify-between gap-3 rounded-md border border-border-strong bg-surface/95 px-3.5 py-2.5 text-xs text-text-secondary shadow-xl backdrop-blur-sm lg:fixed lg:right-5 lg:bottom-5 lg:z-30 lg:mb-0 lg:max-w-xs"
    >
      <div className="flex min-w-0 items-start gap-2">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
        <span className="leading-relaxed">
          Opened <strong className="tabular-nums text-text-primary">{openCount}</strong> times with zero recall checks. Highlight a key phrase to test yourself, or try a{' '}
          <Link to="/mock-tests" className="text-accent underline underline-offset-2">
            Mock Test
          </Link>
          .
        </span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss recall nudge"
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-text-muted hover:bg-surface-hover hover:text-text-primary"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </motion.div>
  )
}
