import { useRef, useState } from 'react'
import { Camera, Keyboard, Mic, MicOff, AlertTriangle } from 'lucide-react'
import { isSpeechRecognitionSupported, startSpeechCapture } from '~/core/capture/speech'
import { runLocalOcr } from '~/core/capture/ocr'

export type CaptureMode = 'write' | 'speak' | 'scan'

interface UnifiedCaptureProps {
  value: string
  mode: CaptureMode
  onChange: (value: string, source: CaptureMode) => void
  onModeChange: (mode: CaptureMode) => void
  placeholder?: string
}

export function UnifiedCapture({
  value,
  mode,
  onChange,
  onModeChange,
  placeholder = 'Type your recalled answer…',
}: UnifiedCaptureProps) {
  const [listening, setListening] = useState(false)
  const [ocrProgress, setOcrProgress] = useState<number | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const stopSpeechRef = useRef<(() => void) | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleToggleSpeech = () => {
    if (listening) {
      stopSpeechRef.current?.()
      setListening(false)
      return
    }
    setNotice(null)
    setListening(true)
    stopSpeechRef.current = startSpeechCapture({
      onTranscript: (text) => onChange(text, 'speak'),
      onError: (msg) => setNotice(msg),
      onEnd: () => setListening(false),
    })
  }

  const handleScanFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setNotice(null)
    setOcrProgress(0)
    try {
      const result = await runLocalOcr(file, setOcrProgress)
      onChange(result.text, 'scan')
      if (result.warning) {
        setNotice(result.warning)
      } else {
        setNotice('Review and edit the scanned text below before submitting.')
      }
    } catch {
      setNotice('OCR failed to read that image. Try a clearer photo or type your answer.')
    } finally {
      setOcrProgress(null)
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-1 rounded border border-border-subtle bg-canvas p-0.5">
        {([
          { id: 'write', label: 'Write', Icon: Keyboard },
          { id: 'speak', label: 'Speak', Icon: Mic },
          { id: 'scan', label: 'Scan', Icon: Camera },
        ] as const).map(({ id, label, Icon }) => {
          const active = mode === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setNotice(null)
                onModeChange(id)
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded px-2 py-1 text-xs font-medium transition-colors ${
                active
                  ? 'bg-surface-hover text-text-primary'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              <Icon className="h-3 w-3" aria-hidden="true" />
              {label}
            </button>
          )
        })}
      </div>

      {mode === 'speak' && (
        <div className="flex items-center justify-between gap-2 rounded border border-border-subtle bg-canvas/60 px-2.5 py-2">
          <span className="text-xs text-text-secondary">
            {isSpeechRecognitionSupported()
              ? listening
                ? 'Listening… speak your answer clearly.'
                : 'Press Start to dictate into the box below.'
              : 'Voice input unavailable in this browser. Switch to Write.'}
          </span>
          <button
            type="button"
            disabled={!isSpeechRecognitionSupported()}
            onClick={handleToggleSpeech}
            className={`inline-flex shrink-0 items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${
              listening
                ? 'bg-[var(--hl-recall-miss)] text-[#111317]'
                : 'bg-accent text-[#0b1116] hover:bg-[var(--accent-primary-hover)]'
            } disabled:opacity-45`}
          >
            {listening ? <MicOff className="h-3 w-3" aria-hidden="true" /> : <Mic className="h-3 w-3" aria-hidden="true" />}
            {listening ? 'Stop' : 'Start'}
          </button>
        </div>
      )}

      {mode === 'scan' && (
        <div className="flex items-center justify-between gap-2 rounded border border-dashed border-border-strong bg-canvas/60 px-2.5 py-2">
          <span className="text-xs text-text-secondary">
            {ocrProgress !== null
              ? `Scanning image… ${ocrProgress}%`
              : 'Upload a photo of handwritten or printed notes (runs locally via Tesseract.js).'}
          </span>
          <button
            type="button"
            disabled={ocrProgress !== null}
            onClick={() => fileRef.current?.click()}
            className="inline-flex shrink-0 items-center gap-1 rounded border border-border-strong bg-surface px-2.5 py-1 text-xs font-medium text-text-primary hover:bg-surface-hover disabled:opacity-50"
          >
            <Camera className="h-3 w-3 text-accent" aria-hidden="true" />
            Choose Image
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleScanFile}
            className="sr-only"
            aria-label="Choose image for OCR scan"
          />
        </div>
      )}

      <div>
        <label htmlFor="unified-capture-textarea" className="sr-only">
          Your answer
        </label>
        <textarea
          id="unified-capture-textarea"
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value, mode)}
          placeholder={placeholder}
          className="w-full rounded border border-border-subtle bg-canvas px-2.5 py-2 text-xs leading-relaxed text-text-primary placeholder:text-text-muted focus:border-accent"
        />
      </div>

      {notice && (
        <p role="status" aria-live="polite" className="flex items-start gap-1.5 text-[11px] text-[var(--hl-recall-shaky)]">
          <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </p>
      )}
    </div>
  )
}
