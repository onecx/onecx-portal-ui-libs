/**
 * Switching `overlayFullPage` while the directive is live must swap the two overlays cleanly.
 * @vitest-environment jsdom
 */
import {
  LoadingIndicatorA11y,
  fullPageOverlayOf,
  fullPageOverlaysOf,
  loadInMode,
  mountLoadingIndicatorA11y,
  stopInMode,
  unmount,
} from './loading-indicator.a11y.spec-setup'

describe('LoadingIndicatorDirective (mode switching)', () => {
  let context: LoadingIndicatorA11y

  beforeEach(async () => {
    context = await mountLoadingIndicatorA11y()
  })

  afterEach(() => {
    unmount(context)
  })

  it('should leave no residual element-overlay after switching from full page to element mode', () => {
    loadInMode(context, 'full-page')
    stopInMode(context, 'full-page')
    loadInMode(context, 'element')
    expect(context.host.classList.contains('element-overlay')).toBe(true)

    stopInMode(context, 'element')
    expect(context.host.classList.contains('element-overlay')).toBe(false)
    expect(context.host.querySelector('.loader')).toBeFalsy()
    expect(fullPageOverlayOf(context)).toBeFalsy()
  })

  it('should swap overlays when the mode changes while loading', () => {
    loadInMode(context, 'full-page')
    loadInMode(context, 'element')
    expect(fullPageOverlayOf(context)).toBeFalsy()
    expect(context.host.classList.contains('element-overlay')).toBe(true)

    loadInMode(context, 'full-page')
    expect(context.host.classList.contains('element-overlay')).toBe(false)
    expect(context.host.querySelector('.loader')).toBeFalsy()
    expect(fullPageOverlaysOf(context)).toHaveLength(1)

    stopInMode(context, 'full-page')
    expect(fullPageOverlayOf(context)).toBeFalsy()
  })
})
