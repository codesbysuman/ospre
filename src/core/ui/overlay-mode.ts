export const MOBILE_BREAKPOINT_PX = 640

export type OverlayMode = 'sheet' | 'dialog'

/**
 * Chooses a portal bottom sheet on mobile widths and a centered dialog on tablet/desktop.
 * Kept pure so viewport logic stays testable without a DOM.
 */
export function getOverlayMode(viewportWidth: number): OverlayMode {
  return viewportWidth > 0 && viewportWidth < MOBILE_BREAKPOINT_PX ? 'sheet' : 'dialog'
}
