import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { BottomSheet } from './BottomSheet'

interface ResponsiveMenuProps {
  open: boolean
  title: string
  ariaLabel: string
  align?: 'left' | 'right'
  onClose: () => void
  children: ReactNode
}

/**
 * Reusable popover on desktop (>= 640px) and portal BottomSheet on mobile (< 640px).
 */
export function ResponsiveMenu({
  open,
  title,
  ariaLabel,
  align = 'left',
  onClose,
  children,
}: ResponsiveMenuProps) {
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const sync = () => setIsMobile(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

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
        <>
          <div className="fixed inset-0 z-40" onClick={onClose} aria-hidden="true" />
          <motion.div
            role="dialog"
            aria-label={ariaLabel}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className={`absolute top-full z-50 mt-2 w-72 rounded-lg border border-border-strong bg-surface p-3 shadow-2xl ${
              align === 'right' ? 'right-0' : 'left-0'
            }`}
          >
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-text-primary">{title}</span>
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${title.toLowerCase()}`}
                className="inline-flex h-6 w-6 items-center justify-center rounded text-text-muted hover:bg-surface-hover hover:text-text-primary"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
