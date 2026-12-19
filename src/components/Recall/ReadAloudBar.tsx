import { useEffect, useState } from 'react'
import { Pause, Play, Square, Volume2 } from 'lucide-react'

interface ReadAloudBarProps {
  text: string | null
  onClose: () => void
}

export function ReadAloudBar({ text, onClose }: ReadAloudBarProps) {
  const [playing, setPlaying] = useState(false)
  const [paused, setPaused] = useState(false)
  const [rate, setRate] = useState(1)
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window

  useEffect(() => {
    if (!text || !supported) return
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.rate = rate
    utter.onend = () => {
      setPlaying(false)
      setPaused(false)
    }
    utter.onerror = () => {
      setPlaying(false)
      setPaused(false)
    }
    setPlaying(true)
    setPaused(false)
    window.speechSynthesis.speak(utter)

    return () => {
      window.speechSynthesis.cancel()
    }
  }, [text, rate, supported])

  if (!text) return null

  const handleTogglePause = () => {
    if (!supported) return
    if (paused) {
      window.speechSynthesis.resume()
      setPaused(false)
    } else {
      window.speechSynthesis.pause()
      setPaused(true)
    }
  }

  const handleStop = () => {
    if (supported) window.speechSynthesis.cancel()
    setPlaying(false)
    setPaused(false)
    onClose()
  }

  return (
    <div
      role="region"
      aria-label="Read aloud controls"
      className="fixed bottom-4 left-1/2 z-40 flex max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-full border border-border-strong bg-surface px-3.5 py-2 shadow-xl"
    >
      <Volume2 className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
      <span className="max-w-[140px] truncate text-xs text-text-secondary sm:max-w-[220px]">
        {supported ? text : 'Speech synthesis unavailable'}
      </span>

      {supported && (
        <>
          <button
            type="button"
            onClick={handleTogglePause}
            aria-label={paused ? 'Resume reading aloud' : 'Pause reading aloud'}
            className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-surface-hover text-text-primary hover:text-accent"
          >
            {paused || !playing ? (
              <Play className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Pause className="h-3 w-3" aria-hidden="true" />
            )}
          </button>
          <select
            aria-label="Playback speed"
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="rounded border border-border-subtle bg-canvas px-1.5 py-0.5 text-[11px] tabular-nums text-text-primary"
          >
            <option value={0.85}>0.85×</option>
            <option value={1}>1.0×</option>
            <option value={1.25}>1.25×</option>
            <option value={1.5}>1.5×</option>
          </select>
        </>
      )}

      <button
        type="button"
        onClick={handleStop}
        aria-label="Stop reading aloud"
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-text-muted hover:bg-surface-hover hover:text-text-primary"
      >
        <Square className="h-3 w-3" aria-hidden="true" />
      </button>
    </div>
  )
}
