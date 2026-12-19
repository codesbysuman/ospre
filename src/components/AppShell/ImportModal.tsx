import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { Check, Copy, FileUp, X } from 'lucide-react'
import { BottomSheet } from '~/components/Drawer/BottomSheet'
import { NOTE_AI_PROMPT } from '~/core/prompts/ai-prompts'

interface ImportModalProps {
  open: boolean
  onClose: () => void
  onImport: (rawMd: string) => Promise<void>
}

export function ImportModal({ open, onClose, onImport }: ImportModalProps) {
  const [markdown, setMarkdown] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [copiedPrompt, setCopiedPrompt] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const sync = () => setIsMobile(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      setMarkdown(text)
      setError(null)
    } catch {
      setError('Could not read the selected file. Try pasting its text instead.')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!markdown.trim()) {
      setError('Paste Markdown text or choose a .md file first.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onImport(markdown)
      setMarkdown('')
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import note.')
    } finally {
      setSaving(false)
    }
  }

  const formContent = (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-dashed border-border-strong bg-canvas/60 px-3 py-2.5">
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard.writeText(NOTE_AI_PROMPT)
            setCopiedPrompt(true)
            window.setTimeout(() => setCopiedPrompt(false), 2000)
          }}
          className="inline-flex items-center gap-1.5 rounded border border-border-subtle bg-surface px-2.5 py-1 text-xs font-medium text-text-secondary hover:border-accent hover:text-text-primary"
        >
          {copiedPrompt ? (
            <Check className="h-3.5 w-3.5 text-(--hl-recall-sure)" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          )}
          {copiedPrompt ? 'Prompt Copied' : 'Copy AI Note Prompt'}
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded border border-border-strong bg-surface px-2.5 py-1 text-xs font-medium text-text-primary hover:bg-surface-hover"
        >
          <FileUp className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          Choose .md File
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".md,.markdown,.txt"
          onChange={handleFileChange}
          className="sr-only"
          aria-label="Choose Markdown file"
        />
      </div>

      <div>
        <label htmlFor="paste-md-input" className="mb-1.5 block text-xs font-medium text-text-secondary">
          Or paste raw Markdown
        </label>
        <textarea
          id="paste-md-input"
          name="raw_md"
          rows={isMobile ? 7 : 9}
          value={markdown}
          onChange={(e) => setMarkdown(e.target.value)}
          placeholder={'# Lecture Notes\n\nPaste standard Markdown or YAML frontmatter…'}
          className="w-full rounded border border-border-subtle bg-canvas p-3 font-mono text-xs leading-relaxed text-text-primary placeholder:text-text-muted focus:border-accent"
          spellCheck={false}
        />
      </div>

      {error && (
        <p role="alert" className="text-xs text-(--hl-recall-miss)">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-border-subtle px-3 py-1.5 text-xs font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded bg-accent px-3.5 py-1.5 text-xs font-semibold text-[#0b1116] hover:bg-(--accent-primary-hover) disabled:opacity-60"
        >
          {saving ? 'Importing…' : 'Import Note'}
        </button>
      </div>
    </form>
  )

  if (isMobile) {
    return (
      <BottomSheet
        open={open}
        title="Import Markdown Note"
        ariaLabel="Import Markdown note"
        onClose={onClose}
      >
        {formContent}
      </BottomSheet>
    )
  }

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="import-modal-title"
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-lg border border-border-strong bg-surface p-5 overscroll-contain"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id="import-modal-title" className="text-base font-semibold text-text-primary">
                Import Markdown Note
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close import dialog"
                className="inline-flex h-7 w-7 items-center justify-center rounded text-text-secondary hover:bg-surface-hover hover:text-text-primary"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {formContent}
          </motion.div>
        </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  )
}
