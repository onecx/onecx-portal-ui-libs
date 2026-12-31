/**
 * Accessibility specs for the loading indicator, mounted through the shared `a11y.spec-setup` helpers.
 * axe-core needs a full DOM implementation (jsdom) to run its checks.
 * @vitest-environment jsdom
 */
import { TestBed } from '@angular/core/testing'
import axe from 'axe-core'
import { throwError } from 'rxjs'
import { TranslateService } from '@ngx-translate/core'
import {
  LoadingIndicatorA11y,
  buttonOf,
  deferStartTranslation,
  inertNodesOnThePage,
  mockLoggerWarning,
  mountLoadingIndicatorA11y,
  settle,
  startLoading,
  stopLoading,
  unmount,
} from './loading-indicator.a11y.spec-setup'

describe('LoadingIndicatorDirective (announcements)', () => {
  let context: LoadingIndicatorA11y

  beforeEach(async () => {
    context = await mountLoadingIndicatorA11y()
  })

  afterEach(() => {
    unmount(context)
  })

  it('should not announce anything initially', async () => {
    await context.fixture.whenStable()
    expect(context.announceSpy).not.toHaveBeenCalled()
  })

  it('should announce start and end of loading exactly once', async () => {
    await startLoading(context)
    expect(context.announceSpy).toHaveBeenCalledTimes(1)
    expect(context.announceSpy).toHaveBeenLastCalledWith('Loading', 'polite')

    context.setMode('full-page')
    await settle(context.fixture)
    expect(context.announceSpy).toHaveBeenCalledTimes(1)

    await stopLoading(context)
    expect(context.announceSpy).toHaveBeenCalledTimes(2)
    expect(context.announceSpy).toHaveBeenLastCalledWith('Loading finished', 'polite')

    await stopLoading(context)
    expect(context.announceSpy).toHaveBeenCalledTimes(2)
  })

  it('should announce start before end even if the start translation resolves later', async () => {
    const translate = deferStartTranslation()

    await startLoading(context)
    await stopLoading(context)
    expect(context.announceSpy).not.toHaveBeenCalled()

    translate.started.next('Loading')
    await settle(context.fixture)
    expect(context.announceSpy.mock.calls).toEqual([
      ['Loading', 'polite'],
      ['Loading finished', 'polite'],
    ])
  })
})

describe('LoadingIndicatorDirective (announcements that must not be spoken)', () => {
  let context: LoadingIndicatorA11y
  // The directive builds its logger when it is constructed, so the spy has to be in place before
  // the first fixture of a test is created.
  const warnSpy = mockLoggerWarning()

  beforeEach(async () => {
    context = await mountLoadingIndicatorA11y()
  })

  afterEach(() => {
    unmount(context)
  })

  it('should not announce after the directive was destroyed', async () => {
    context.fixture.componentInstance.isLoading = true
    context.fixture.detectChanges()
    context.fixture.destroy()
    await new Promise((resolve) => setTimeout(resolve))
    expect(context.announceSpy).not.toHaveBeenCalled()
  })

  it('should handle translation errors and keep announcing afterwards', async () => {
    vi.spyOn(TestBed.inject(TranslateService), 'get').mockReturnValueOnce(throwError(() => new Error('failed')))

    await startLoading(context)
    expect(context.announceSpy).not.toHaveBeenCalled()
    expect(warnSpy).toHaveBeenCalledWith('Failed to announce loading state', expect.any(Error))

    await stopLoading(context)
    expect(context.announceSpy).toHaveBeenCalledWith('Loading finished', 'polite')
  })
})

describe('LoadingIndicatorDirective (host element)', () => {
  let context: LoadingIndicatorA11y

  beforeEach(async () => {
    context = await mountLoadingIndicatorA11y()
  })

  afterEach(() => {
    unmount(context)
  })

  it('should mark the host busy and inert while loading in element mode', async () => {
    context.setMode('element')
    await startLoading(context)
    expect(context.host.getAttribute('aria-busy')).toBe('true')
    expect(context.host.hasAttribute('inert')).toBe(true)

    await stopLoading(context)
    expect(context.host.getAttribute('aria-busy')).toBeNull()
    expect(context.host.hasAttribute('inert')).toBe(false)
  })

  it('should mark the host busy and inert in full page mode and free the page again', async () => {
    context.setMode('full-page')
    await startLoading(context)
    expect(context.host.getAttribute('aria-busy')).toBe('true')
    expect(context.host.hasAttribute('inert')).toBe(true)

    await stopLoading(context)
    expect(context.host.getAttribute('aria-busy')).toBeNull()
    expect(context.host.hasAttribute('inert')).toBe(false)
    expect(inertNodesOnThePage()).toEqual([])
  })

  it('should hide the element loader from the accessibility tree', async () => {
    await startLoading(context)
    expect(context.host.querySelector('.loader')?.getAttribute('aria-hidden')).toBe('true')
  })
})

describe('LoadingIndicatorDirective (loader hidden from assistive technology)', () => {
  let context: LoadingIndicatorA11y

  beforeEach(async () => {
    context = await mountLoadingIndicatorA11y()
  })

  afterEach(() => {
    unmount(context)
  })

  it('should hide the full page loader from the accessibility tree', async () => {
    context.setMode('full-page')
    await startLoading(context)
    const overlay = context.fixture.nativeElement.querySelector('ocx-loading-indicator') as HTMLElement
    expect(overlay.getAttribute('aria-hidden')).toBe('true')
  })

  it.each(['element', 'full-page'] as const)('should have no axe violations while loading (%s)', async (mode) => {
    context.setMode(mode)
    await startLoading(context)
    const results = await axe.run(context.fixture.nativeElement, {
      rules: { region: { enabled: false }, 'color-contrast': { enabled: false } },
    })
    expect(results.violations).toEqual([])
  })
})

describe('LoadingIndicatorDirective (focus)', () => {
  let context: LoadingIndicatorA11y

  beforeEach(async () => {
    context = await mountLoadingIndicatorA11y()
  })

  afterEach(() => {
    unmount(context)
  })

  it('should restore focus to the previously focused element after inert moved it to the body', async () => {
    const inside = buttonOf(context, 'inside')
    inside.focus()
    await startLoading(context)
    // browsers blur the focused descendants of an inert element
    inside.blur()
    expect(document.activeElement).toBe(document.body)

    await stopLoading(context)
    expect(document.activeElement).toBe(inside)
  })

  it('should restore focus when focus stayed inside the host', async () => {
    const inside = buttonOf(context, 'inside')
    inside.focus()
    await startLoading(context)
    await stopLoading(context)
    expect(document.activeElement).toBe(inside)
  })

  it('should focus the host when the previously focused element was removed', async () => {
    buttonOf(context, 'removable').focus()
    await startLoading(context)
    context.setShowInner(false)
    await stopLoading(context)
    expect(context.host.getAttribute('tabindex')).toBe('-1')
    expect(document.activeElement).toBe(context.host)
  })

  it('should keep an existing tabindex when focusing the host', async () => {
    context.host.setAttribute('tabindex', '0')
    buttonOf(context, 'removable').focus()
    await startLoading(context)
    context.setShowInner(false)
    await stopLoading(context)
    expect(context.host.getAttribute('tabindex')).toBe('0')
    expect(document.activeElement).toBe(context.host)
  })

  it('should not move focus when it was outside the host', async () => {
    const outside = buttonOf(context, 'outside')
    outside.focus()
    await startLoading(context)
    await stopLoading(context)
    expect(document.activeElement).toBe(outside)
  })
})

describe('LoadingIndicatorDirective (focus taken elsewhere)', () => {
  let context: LoadingIndicatorA11y

  beforeEach(async () => {
    context = await mountLoadingIndicatorA11y()
  })

  afterEach(() => {
    unmount(context)
  })

  it('should not steal focus when the user moved focus elsewhere during loading', async () => {
    const inside = buttonOf(context, 'inside')
    const outside = buttonOf(context, 'outside')
    inside.focus()
    await startLoading(context)
    outside.focus()
    await stopLoading(context)
    expect(document.activeElement).toBe(outside)
  })
})
