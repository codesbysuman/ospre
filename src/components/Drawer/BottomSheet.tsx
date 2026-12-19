import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'

interface BottomSheetProps {
  open: boolean
  title?: string
  ariaLabel: string
  onClose: () => void
  children: ReactNode
}

/**
 * Reusable portal-mounted bottom sheet for mobile/compact viewports.
 * Escapes any ancestor backdrop-filter/transform containing block cleanly.
 */
export function BottomSheet({
  open,
  title,
  ariaLabel,
  onClose,
  children,
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60"
            aria-hidden="true"
          />

          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[75vh] flex-col rounded-t-2xl border-t border-border-strong bg-surface shadow-2xl overscroll-contain"
          >
            <div className="shrink-0 px-4 pt-2.5 pb-2">
              <div
                className="mx-auto mb-2 h-1 w-10 rounded-full bg-border-strong"
                aria-hidden="true"
              />
              {title && (
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-text-primary">{title}</h2>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label={`Close ${title.toLowerCase()}`}
                    className="inline-flex h-6 w-6 items-center justify-center rounded text-text-muted hover:bg-surface-hover hover:text-text-primary"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-4 pb-6">{children}</div>
          </motion.section>
        </>
      )}
    </AnimatePresence>,
    document.body,
  )
}
