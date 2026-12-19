import { useEffect, useState } from 'react'
import { Check, X } from 'lucide-react'

interface EditModeEditorProps {
  initialValue: string
  onSave: (nextRawMd: string) => Promise<void>
  onCancel: () => void
}

export function EditModeEditor({ initialValue, onSave, onCancel }: EditModeEditorProps) {
  const [draft, setDraft] = useState(initialValue)
  const [saving, setSaving] = useState(false)
  const isDirty = draft !== initialValue

  useEffect(() => {
    setDraft(initialValue)
  }, [initialValue])

  useEffect(() => {
    if (!isDirty) return
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isDirty])

  const handleSave = async () => {
    setSaving(true)
    try {
      await onSave(draft)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[74ch] flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border-subtle bg-surface px-3 py-2">
        <div className="text-xs text-text-secondary">
          <span className="font-medium text-text-primary">Edit Mode</span> — explicit source edits only.{' '}
          {isDirty ? (
            <span className="text-[var(--hl-recall-shaky)]">Unsaved changes</span>
          ) : (
            <span>No changes yet</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1 rounded border border-border-subtle px-2.5 py-1 text-xs font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !isDirty}
            className="inline-flex items-center gap-1 rounded bg-accent px-3 py-1 text-xs font-semibold text-[#0b1116] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? 'Saving…' : 'Save Source'}
          </button>
        </div>
      </div>

      <label htmlFor="markdown-source-editor" className="sr-only">
        Raw Markdown source editor
      </label>
      <textarea
        id="markdown-source-editor"
        name="markdown_source"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        spellCheck={false}
        className="min-h-[65vh] w-full rounded-lg border border-border-subtle bg-surface p-4 font-mono text-sm leading-relaxed text-text-primary focus:border-accent"
      />
    </div>
  )
}
