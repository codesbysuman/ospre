export interface CaptureResult {
  text: string
  source: 'write' | 'speak' | 'scan'
  confidence: number
  warning?: string
}

interface SpeechRecognitionInstance {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string; confidence?: number }>> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance

function getSpeechCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechCtor() !== null
}

export function startSpeechCapture(callbacks: {
  onTranscript: (text: string, confidence: number) => void
  onError: (message: string) => void
  onEnd: () => void
}): (() => void) | null {
  const Ctor = getSpeechCtor()
  if (!Ctor) {
    callbacks.onError('Speech input is not supported in this browser. Use Write mode instead.')
    callbacks.onEnd()
    return null
  }

  const recognition = new Ctor()
  recognition.lang = typeof navigator !== 'undefined' ? navigator.language || 'en-US' : 'en-US'
  recognition.interimResults = true
  recognition.continuous = false
  recognition.maxAlternatives = 1

  recognition.onresult = (event) => {
    let transcript = ''
    let confidence = 0.8
    for (let i = 0; i < event.results.length; i++) {
      const alt = event.results[i]?.[0]
      if (alt) {
        transcript += alt.transcript + ' '
        if (typeof alt.confidence === 'number' && alt.confidence > 0) {
          confidence = alt.confidence
        }
      }
    }
    callbacks.onTranscript(transcript.trim(), confidence)
  }

  recognition.onerror = (event) => {
    const msg =
      event.error === 'not-allowed'
        ? 'Microphone access was denied. Enable it in browser settings or switch to Write.'
        : `Voice capture failed (${event.error}). Switch to Write or try again.`
    callbacks.onError(msg)
  }

  recognition.onend = () => {
    callbacks.onEnd()
  }

  try {
    recognition.start()
  } catch {
    callbacks.onError('Could not start microphone capture. Try again or switch to Write.')
    callbacks.onEnd()
    return null
  }

  return () => {
    try {
      recognition.stop()
    } catch {
      // Ignore stop race conditions
    }
  }
}
