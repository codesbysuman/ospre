import { describe, expect, it } from 'vitest'
import { getOverlayMode, MOBILE_BREAKPOINT_PX } from '../src/core/ui/overlay-mode'

describe('overlay presentation by viewport (Create Test sheet bug)', () => {
  it('never uses the portal bottom sheet on tablet or desktop widths', () => {
    expect(getOverlayMode(1440)).toBe('dialog')
    expect(getOverlayMode(1024)).toBe('dialog')
    expect(getOverlayMode(768)).toBe('dialog')
    expect(getOverlayMode(MOBILE_BREAKPOINT_PX)).toBe('dialog')
  })

  it('uses the bottom sheet only on mobile widths', () => {
    expect(getOverlayMode(639)).toBe('sheet')
    expect(getOverlayMode(390)).toBe('sheet')
    expect(getOverlayMode(320)).toBe('sheet')
  })
})
