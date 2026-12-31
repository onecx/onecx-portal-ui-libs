/**
 * Covers what the directive does to the page **around** the host while a full page overlay is up.
 * @vitest-environment jsdom
 */
import {
  LoadingIndicatorA11y,
  appendToPage,
  buttonOf,
  divWithClass,
  inertDiv,
  mountLoadingIndicatorA11y,
  settle,
  startLoading,
  stopLoading,
  unmount,
} from './loading-indicator.a11y.spec-setup'

describe('LoadingIndicatorDirective (page around a full page overlay)', () => {
  let context: LoadingIndicatorA11y

  beforeEach(async () => {
    context = await mountLoadingIndicatorA11y()
    context.setMode('full-page')
  })

  afterEach(() => {
    unmount(context)
  })

  it('should restore focus to an element outside the host when loading ends', async () => {
    const outside = buttonOf(context, 'outside')
    outside.focus()
    await startLoading(context)
    expect(outside.closest('[inert]')).toBeTruthy()

    await stopLoading(context)
    expect(document.activeElement).toBe(outside)
  })

  it('should keep the rest of the page usable again after a full page load', async () => {
    await startLoading(context)
    await stopLoading(context)
    expect(buttonOf(context, 'outside').hasAttribute('inert')).toBe(false)
  })

  it('should not inert the page around an element-only overlay', async () => {
    context.setMode('element')
    await startLoading(context)
    expect(buttonOf(context, 'outside').hasAttribute('inert')).toBe(false)
  })

  it('should block the page when the mode changes to full page while loading', async () => {
    const outside = buttonOf(context, 'outside')
    context.setMode('element')
    await startLoading(context)
    expect(outside.hasAttribute('inert')).toBe(false)

    context.setMode('full-page')
    await settle(context.fixture)
    expect(outside.hasAttribute('inert')).toBe(true)
    expect(context.announceSpy).toHaveBeenCalledTimes(1)

    context.setMode('element')
    await settle(context.fixture)
    expect(outside.hasAttribute('inert')).toBe(false)
  })
})

describe('LoadingIndicatorDirective (page elements it must leave alone)', () => {
  let context: LoadingIndicatorA11y

  beforeEach(async () => {
    context = await mountLoadingIndicatorA11y()
    context.setMode('full-page')
  })

  afterEach(() => {
    unmount(context)
  })

  it('should leave an element that was already inert for another reason inert', async () => {
    const other = appendToPage(inertDiv())
    await startLoading(context)
    await stopLoading(context)
    expect(other.hasAttribute('inert')).toBe(true)
  })

  it('should never inert the body, which holds the host and the live region', async () => {
    await startLoading(context)
    expect(document.body.hasAttribute('inert')).toBe(false)
    await stopLoading(context)
    expect(document.body.hasAttribute('inert')).toBe(false)
  })

  it('should not remember a focus that is not an element', async () => {
    // The host becomes inert while loading, so a document that has lost its active element must not
    // be remembered as a focus target to restore.
    const activeElement = document.activeElement
    Object.defineProperty(document, 'activeElement', { configurable: true, get: () => null })
    try {
      await startLoading(context)
    } finally {
      Object.defineProperty(document, 'activeElement', { configurable: true, value: activeElement })
    }
    expect(context.host.hasAttribute('inert')).toBe(true)

    await stopLoading(context)
    expect(context.host.hasAttribute('inert')).toBe(false)
  })

  it('should not inert overlay containers and live regions while loading full page', async () => {
    const overlay = appendToPage(divWithClass('cdk-overlay-container'))
    const liveRegion = appendToPage(divWithClass('cdk-live-announcer-element'))

    await startLoading(context)
    expect(overlay.hasAttribute('inert')).toBe(false)
    expect(liveRegion.hasAttribute('inert')).toBe(false)

    await stopLoading(context)
    expect(overlay.hasAttribute('inert')).toBe(false)
    expect(liveRegion.hasAttribute('inert')).toBe(false)
  })

  it('should block a sibling page without swallowing the host in its own ancestor', async () => {
    const sibling = document.createElement('button')
    context.page.append(sibling)

    await startLoading(context)

    // inerting the container around the host would hide the host and the full page overlay it
    // renders from assistive technology along with the rest of the page
    expect(context.page.hasAttribute('inert')).toBe(false)
    expect(sibling.hasAttribute('inert')).toBe(true)
    expect(context.host.hasAttribute('inert')).toBe(true)
    expect(document.querySelector('.cdk-live-announcer-element')?.closest('[inert]')).toBeNull()

    await stopLoading(context)
    expect(sibling.hasAttribute('inert')).toBe(false)
  })
})
