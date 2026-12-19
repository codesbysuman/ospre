import { useCallback, useEffect, useState } from 'react'
import { dbClient } from '~/core/storage/db-client'
import {
  DEFAULT_READER_COLORS,
  DEFAULT_READER_SETTINGS,
  type ReaderColorTokens,
  type ReaderSettings,
} from '~/core/storage/types'

export function applyReaderSettingsToRoot(settings: ReaderSettings): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.style.setProperty('--reader-font-scale', String(settings.fontScale))
  root.style.setProperty('--hl-recall-sure', settings.colors.hlRecallSure)
  root.style.setProperty('--hl-recall-shaky', settings.colors.hlRecallShaky)
  root.style.setProperty('--hl-recall-miss', settings.colors.hlRecallMiss)
  root.style.setProperty('--md-h2-color', settings.colors.mdH2Color)
  root.style.setProperty('--md-blockquote-border', settings.colors.mdBlockquoteBorder)
  root.style.setProperty('--md-code-bg', settings.colors.mdCodeBg)
  root.style.setProperty('--md-link-color', settings.colors.mdLinkColor)
}

export function useReaderSettings() {
  const [settings, setSettings] = useState<ReaderSettings>(DEFAULT_READER_SETTINGS)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let active = true
    dbClient.getSettings().then((saved) => {
      if (!active) return
      setSettings(saved)
      applyReaderSettingsToRoot(saved)
      setLoaded(true)
    })
    return () => {
      active = false
    }
  }, [])

  const updateSettings = useCallback((next: ReaderSettings) => {
    setSettings(next)
    applyReaderSettingsToRoot(next)
    void dbClient.saveSettings(next)
  }, [])

  const setFontScale = useCallback(
    (scale: number) => {
      const clamped = Math.max(0.85, Math.min(1.4, Number(scale.toFixed(2))))
      updateSettings({ ...settings, fontScale: clamped })
    },
    [settings, updateSettings],
  )

  const toggleFocusMode = useCallback(() => {
    updateSettings({ ...settings, focusMode: !settings.focusMode })
  }, [settings, updateSettings])

  const updateColor = useCallback(
    (key: keyof ReaderColorTokens, value: string) => {
      updateSettings({
        ...settings,
        colors: { ...settings.colors, [key]: value },
      })
    },
    [settings, updateSettings],
  )

  const resetColors = useCallback(() => {
    updateSettings({
      ...settings,
      colors: { ...DEFAULT_READER_COLORS },
    })
  }, [settings, updateSettings])

  return {
    settings,
    loaded,
    setFontScale,
    toggleFocusMode,
    updateColor,
    resetColors,
  }
}
