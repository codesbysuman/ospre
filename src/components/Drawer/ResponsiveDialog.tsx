import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { useIsMobile } from '~/hooks/useIsMobile'
import { BottomSheet } from './BottomSheet'

interface ResponsiveDialogProps {
  open: boolean
  title?: string
  ariaLabel: string
  onClose: () => void
  maxWidthClass?: string
  children: React.ReactNode
}

/**
 * Reusable popup container:
 * - Mobile (< sm): renders BottomSheet
 * - Desktop (>= sm): renders a centered modal dialog with backdrop & Escape dismiss
 */
export function ResponsiveDialog({
  open,
  title,
  ariaLabel,
  onClose,
  maxWidthClass = 'max-w-md',
  children,
}: ResponsiveDialogProps) {
  const isMobile = useIsMobile()

  useEffect(() => {
    if (!open || isMobile) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, isMobile, onClose])

  if (isMobile) {
    return (
      <BottomSheet open={open} title={title} ariaLabel={ariaLabel} onClose={onClose}>
        {children}
      </BottomSheet>
    )
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            initial={{ opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 4 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${maxWidthClass} rounded-lg border border-border-strong bg-surface p-5 shadow-2xl`}
          >
            {title && (
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-text-primary">{title}</h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={`Close ${ariaLabel}`}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-text-muted hover:bg-surface-hover hover:text-text-primary"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
