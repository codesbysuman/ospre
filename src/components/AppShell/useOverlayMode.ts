import { useEffect, useState } from 'react'
import { getOverlayMode, type OverlayMode } from '~/core/ui/overlay-mode'

/**
 * Tracks whether overlays should render as a mobile bottom sheet or a desktop dialog.
 * Initializes as 'dialog' so desktop never flashes a portal sheet during hydration.
 */
export function useOverlayMode(): OverlayMode {
  const [mode, setMode] = useState<OverlayMode>('dialog')

  useEffect(() => {
    const sync = () => setMode(getOverlayMode(window.innerWidth))
    sync()
    window.addEventListener('resize', sync)
    return () => window.removeEventListener('resize', sync)
  }, [])

  return mode
}
