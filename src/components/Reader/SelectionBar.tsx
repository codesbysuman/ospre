import { useLayoutEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Brain, HelpCircle, Highlighter, Volume2 } from 'lucide-react'
import type { DidYouMeanSuggestion } from '~/core/context-resolver/resolver'

const HIGHLIGHT_PRESETS = ['#d49b4b', '#4ca882', '#6ba8c7', '#a18cd1', '#d46a6a']

export interface SelectionRect {
  top: number
  bottom: number
  left: number
  width: number
}

interface SelectionBarProps {
  rect: SelectionRect
  suggestion: DidYouMeanSuggestion | null
  highlightColor: string
  onHighlightColorChange: (color: string) => void
  onAcceptSuggestion: (suggestedText: string) => void
  onRead: () => void
  onDoubt: () => void
  onRecall: () => void
  onHighlight: (color: string) => void
}

/**
 * Smart viewport-aware floating selection bar: Read · Doubt · Recall · Highlight [■]
 * Auto-flips above/below selection and clamps horizontally inside the viewport.
 */
export function SelectionBar({
  rect,
  suggestion,
  highlightColor,
  onHighlightColorChange,
  onAcceptSuggestion,
  onRead,
  onDoubt,
  onRecall,
  onHighlight,
}: SelectionBarProps) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const barRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ top: number; left: number; placeBelow: boolean }>({
    top: Math.max(56, rect.top - 50),
    left: Math.max(12, rect.left),
    placeBelow: false,
  })

  useLayoutEffect(() => {
    const el = barRef.current
    const barWidth = el?.offsetWidth ?? 290
    const barHeight = el?.offsetHeight ?? 40
    const vw = window.innerWidth
    const vh = window.innerHeight
    const pad = 12
    const topSafe = 56 // below sticky 48px header

    // Center horizontally over the selection, then clamp cleanly to viewport edges
    const idealLeft = rect.left + rect.width / 2 - barWidth / 2
    const clampedLeft = Math.max(pad, Math.min(vw - barWidth - pad, idealLeft))

    // Place above if room exists; otherwise flip below the selection
    const spaceAbove = rect.top - topSafe
    const placeBelow = spaceAbove < barHeight + 12 && rect.bottom + barHeight + 12 < vh
    const rawTop = placeBelow ? rect.bottom + 8 : rect.top - barHeight - 8
    const clampedTop = Math.max(topSafe, Math.min(vh - barHeight - pad, rawTop))

    setPos({ top: clampedTop, left: clampedLeft, placeBelow })
  }, [rect, suggestion])

  return (
    <motion.div
      ref={barRef}
      data-ospre-selection-bar="true"
      role="toolbar"
      aria-label="Selection actions"
      initial={{ opacity: 0, y: pos.placeBelow ? -4 : 6, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: pos.placeBelow ? -4 : 4, scale: 0.96 }}
      transition={{ duration: 0.14, ease: 'easeOut' }}
      style={{ top: pos.top, left: pos.left }}
      className="fixed z-40 flex flex-col gap-1"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="relative flex items-center divide-x divide-border-subtle overflow-visible rounded-md border border-border-strong bg-elevated shadow-xl">
        <button
          type="button"
          onClick={onRead}
          className="inline-flex items-center gap-1.5 rounded-l-md px-2.5 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-hover hover:text-accent"
        >
          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          Read
        </button>
        <button
          type="button"
          onClick={onDoubt}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-hover hover:text-accent"
        >
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Doubt
        </button>
        <button
          type="button"
          onClick={onRecall}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-hover hover:text-accent"
        >
          <Brain className="h-3.5 w-3.5" aria-hidden="true" />
          Recall
        </button>
        <div className="relative flex items-center rounded-r-md">
          <button
            type="button"
            onClick={() => onHighlight(highlightColor)}
            title="Highlight selected text (stored in DB, never edits .md)"
            className="inline-flex items-center gap-1.5 py-1.5 pr-1.5 pl-2.5 text-xs font-medium text-text-primary hover:bg-surface-hover"
          >
            <Highlighter className="h-3.5 w-3.5" style={{ color: highlightColor }} aria-hidden="true" />
            Highlight
          </button>
          <button
            type="button"
            onClick={() => setPickerOpen((o) => !o)}
            aria-label="Choose highlight color"
            aria-expanded={pickerOpen}
            title="Change highlight color"
            className="flex h-full items-center rounded-r-md px-1.5 py-1.5 hover:bg-surface-hover"
          >
            <span
              className="block h-3.5 w-3.5 rounded-[3px] border border-white/25"
              style={{ backgroundColor: highlightColor }}
            />
          </button>

          {pickerOpen && (
            <div
              className={`absolute right-0 z-50 flex w-fit items-center gap-1.5 rounded-md border border-border-strong bg-surface px-2 py-1.5 shadow-xl ${
                pos.top + 88 > window.innerHeight ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
              }`}
            >
              {HIGHLIGHT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  aria-label={`Set highlight color ${preset}`}
                  onClick={() => {
                    onHighlightColorChange(preset)
                    setPickerOpen(false)
                  }}
                  className={`h-4 w-4 rounded-[3px] border transition-transform hover:scale-110 ${
                    highlightColor.toLowerCase() === preset.toLowerCase()
                      ? 'border-white scale-110'
                      : 'border-white/20'
                  }`}
                  style={{ backgroundColor: preset }}
                />
              ))}
              <label
                className="relative h-4 w-4 cursor-pointer overflow-hidden rounded-[3px] border border-white/25"
                title="Custom color"
              >
                <span className="sr-only">Custom highlight color</span>
                <input
                  type="color"
                  value={highlightColor}
                  onChange={(e) => onHighlightColorChange(e.target.value)}
                  className="absolute -inset-2 h-8 w-8 cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {suggestion && (
        <button
          type="button"
          title={suggestion.reason}
          onClick={() => onAcceptSuggestion(suggestion.suggestedText)}
          className="flex w-fit max-w-[300px] items-center gap-1.5 rounded border border-accent/40 bg-surface px-2.5 py-1 text-left text-[11px] text-accent shadow-lg hover:bg-surface-hover"
        >
          <span className="truncate">
            Did you mean “<strong>{suggestion.suggestedText}</strong>”?
          </span>
        </button>
      )}
    </motion.div>
  )
}
