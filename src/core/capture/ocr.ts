import type { CaptureResult } from './speech'

const LOW_CONFIDENCE_THRESHOLD = 0.62

/**
 * Lazy-loads Tesseract.js WASM OCR only when a user opens Scan mode.
 * Always prompts the user to review/edit the recognized text before submission.
 */
export async function runLocalOcr(
  file: File | Blob,
  onProgress?: (pct: number) => void,
): Promise<CaptureResult> {
  const { createWorker } = await import('tesseract.js')

  const worker = await createWorker('eng', 1, {
    logger: (message) => {
      if (message.status === 'recognizing text' && typeof message.progress === 'number') {
        onProgress?.(Math.round(message.progress * 100))
      }
    },
  })

  try {
    const { data } = await worker.recognize(file)
    const rawText = (data.text ?? '').replace(/\r\n/g, '\n').trim()
    const confidence = Math.max(0, Math.min(1, (data.confidence ?? 0) / 100))

    if (!rawText || !/[a-zA-Z0-9]/.test(rawText)) {
      return {
        text: '',
        source: 'scan',
        confidence,
        warning: 'No readable text detected. Try a brighter, steadier photo or type your answer.',
      }
    }

    const warning =
      confidence < LOW_CONFIDENCE_THRESHOLD
        ? `Low scan confidence (${Math.round(confidence * 100)}%). Review and edit the text carefully before submitting.`
        : undefined

    return {
      text: rawText,
      source: 'scan',
      confidence,
      warning,
    }
  } finally {
    await worker.terminate()
  }
}
