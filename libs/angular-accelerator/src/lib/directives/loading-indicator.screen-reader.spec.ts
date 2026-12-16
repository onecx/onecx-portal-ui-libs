/**
 * Screen-reader accessibility test for the loading indicator.
 *
 * Unlike `loading-indicator.directive.spec.ts`, which spies on `LiveAnnouncer.announce` to assert
 * *what* the directive asks to be announced, this spec drives the **real** CDK `LiveAnnouncer`
 * (no spy) and reads the actual `aria-live` region it maintains in the DOM. A screen reader does
 * exactly that: it watches an `aria-live="polite"` element and speaks its new content. So asserting
 * on the live region's `textContent` is an end-to-end check of what assistive technology will hear.
 *
 * The CDK live region is `<div class="cdk-live-announcer-element" aria-live="polite" aria-atomic="true">`
 * appended to `document.body`. `announce()` clears it, then sets the message after a ~100ms debounce,
 * so assertions poll the element until the expected text appears (or the timeout fails).
 *
 * axe-core (and a full DOM) is not needed here; jsdom is used for faithful `document.body`/focus
 * semantics.
 * @jest-environment jsdom
 */
import { ChangeDetectionStrategy, Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { TranslateService } from '@ngx-translate/core'
import { Subject } from 'rxjs'
import { LoadingIndicatorDirective } from './loading-indicator.directive'
import { LoadingIndicatorComponent } from '../components/loading-indicator/loading-indicator.component'
import { provideTranslateTestingService } from '@onecx/angular-testing'

@Component({
  selector: 'ocx-test-sr',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <main>
      <div id="host" [ocxLoadingIndicator]="isLoading" [overlayFullPage]="fullPage">
        <button id="inside">Inside</button>
      </div>
    </main>
  `,
})
class TestScreenReaderComponent {
  isLoading = false
  fullPage = false
}

describe('LoadingIndicatorDirective (screen reader)', () => {
  const TRANSLATIONS = { OCX_LOADING_INDICATOR: { LOADING_STARTED: 'Loading', LOADING_FINISHED: 'Loading finished' } }

  // The real CDK live region that assistive technology reads out. LiveAnnouncer is always provided
  // in this module, so the element exists for the life of the test; the cast is safe.
  const liveRegion = () => document.querySelector('.cdk-live-announcer-element') as HTMLElement

  // The CDK announcer debounces ~100ms before writing the message, so poll until it appears.
  const waitForLiveText = async (text: string, timeout = 1000) => {
    const start = Date.now()
    while (true) {
      if (liveRegion()?.textContent === text) {
        return
      }
      if (Date.now() - start > timeout) {
        throw new Error(`live region did not reach "${text}" (was "${liveRegion()?.textContent}")`)
      }
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
  }

  let fixture: ComponentFixture<TestScreenReaderComponent>
  let host: HTMLElement

  const toggleLoading = async (isLoading: boolean) => {
    fixture.componentInstance.isLoading = isLoading
    fixture.detectChanges()
    await fixture.whenStable()
    await new Promise((resolve) => setTimeout(resolve)) // flush microtasks queued by the directive
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [LoadingIndicatorDirective, LoadingIndicatorComponent, TestScreenReaderComponent],
      providers: [provideTranslateTestingService({ en: TRANSLATIONS })],
    })
    TestBed.inject(TranslateService).use('en')
    fixture = TestBed.createComponent(TestScreenReaderComponent)
    document.body.appendChild(fixture.nativeElement)
    fixture.detectChanges()
    host = fixture.nativeElement.querySelector('#host')
  })

  afterEach(() => {
    fixture.nativeElement.remove()
  })

  it('exposes a polite, atomic aria-live region that assistive technology can read', async () => {
    const region = liveRegion()
    expect(region).toBeTruthy()
    expect(region.parentElement).toBe(document.body)
    expect(region.getAttribute('aria-live')).toBe('polite')
    expect(region.getAttribute('aria-atomic')).toBe('true')
    // Visually hidden but still in the accessibility tree: a sighted user sees nothing, a screen
    // reader still reads it. That is the whole point of a polite live region.
    expect(region.classList.contains('cdk-visually-hidden')).toBe(true)
  })

  it('reads out "Loading" when loading starts and "Loading finished" when it ends', async () => {
    expect(liveRegion().textContent).toBe('')

    await toggleLoading(true)
    await waitForLiveText('Loading')
    expect(liveRegion().textContent).toBe('Loading')
    expect(liveRegion().getAttribute('aria-live')).toBe('polite')

    await toggleLoading(false)
    await waitForLiveText('Loading finished')
    expect(liveRegion().textContent).toBe('Loading finished')
  })

  it('hears "Loading" before "Loading finished" even when the start translation is still pending when the load ends', async () => {
    // The one scenario where the directive's promise-chained announcements matter: translation is
    // slow enough that the "start" is still in flight when "end" is requested. Drive the REAL
    // announcer through a controllable (slow) translation and read the live region a screen reader
    // would actually hear.
    const translate = TestBed.inject(TranslateService)
    const started = new Subject<string>()
    const finished = new Subject<string>()
    const getSpy = jest
      .spyOn(translate, 'get')
      .mockImplementation((key: string | string[], _interpolateParams?: Record<string, any>) =>
        key === 'OCX_LOADING_INDICATOR.LOADING_STARTED' ? started.asObservable() : finished.asObservable()
      )

    await toggleLoading(true) // requests "start" — translation still pending
    await toggleLoading(false) // requests "end" — chained after "start"

    // Both are pending: the region must not yet show either (no premature/out-of-order write).
    expect(liveRegion().textContent).toBe('')

    // Resolve the start first: the screen reader hears "Loading". If the directive had let "end"
    // race ahead, waitForLiveText('Loading') below would time out — so this await IS the ordering
    // assertion, deterministically (no sampling/racing the debounce).
    started.next('Loading')
    started.complete()
    await waitForLiveText('Loading')

    // Then resolve the finish: the screen reader hears "Loading finished" next.
    finished.next('Loading finished')
    finished.complete()
    await waitForLiveText('Loading finished')

    getSpy.mockRestore()
  })

  it('keeps the covered content non-focusable (inert) and busy while loading', async () => {
    await toggleLoading(true)
    expect(host.hasAttribute('inert')).toBe(true)
    expect(host.getAttribute('aria-busy')).toBe('true')
    // inert inherits down to the covered content, so the inner button is blocked from keyboard/AT too.
    expect(host.querySelector('#inside')?.closest('[inert]')).toBe(host)

    await toggleLoading(false)
    expect(host.hasAttribute('inert')).toBe(false)
    expect(host.hasAttribute('aria-busy')).toBe(false)
  })

  it('leaves the live region on the finished message, not stuck on "Loading", after a full cycle', async () => {
    await toggleLoading(true)
    await waitForLiveText('Loading')
    await toggleLoading(false)
    await waitForLiveText('Loading finished')
    // A screen reader must not leave the user hanging on "Loading" — the final resting text is the
    // completion status.
    expect(liveRegion().textContent).toBe('Loading finished')
  })

  it('full-page mode blocks focus to the WHOLE page, not just the host element', async () => {
    // The full-page overlay (position:fixed; 100%×100%; z-index:99999) covers the entire viewport,
    // so keyboard/AT must be blocked to everything it covers — i.e. the whole page, not only the
    // (small) host element the directive lives on. A focusable element OUTSIDE the host is behind
    // the overlay and must not be reachable while loading.
    const outside = document.createElement('button')
    outside.id = 'outside'
    outside.textContent = 'Outside'
    document.body.appendChild(outside)

    fixture.componentInstance.fullPage = true
    await toggleLoading(true)

    // The host IS inert (focus can't enter the loading region itself)…
    expect(host.hasAttribute('inert')).toBe(true)
    // …and so is the rest of the page covered by the full-screen overlay. The ancestor holding the
    // host is left alone — inerting it would hide the host, its overlay and the live region too.
    expect(outside.hasAttribute('inert')).toBe(true)

    // When loading ends the whole page is made focusable again.
    await toggleLoading(false)
    expect(outside.hasAttribute('inert')).toBe(false)
    expect(host.hasAttribute('inert')).toBe(false)

    outside.remove()
  })

  it('still announces to the screen reader in full-page mode (live region is not inerted away)', async () => {
    // Inerting the page to block focus must NOT also inert the CDK live-announcer region: `inert` on
    // an ancestor removes descendants from the accessibility tree, so if the live region were inert
    // the announcement would be silent. This guards that exclusion while the rest of the page is
    // inert.
    fixture.componentInstance.fullPage = true
    await toggleLoading(true)

    const region = liveRegion()
    expect(region).toBeTruthy()
    expect(region.hasAttribute('inert')).toBe(false)
    // And its nearest inert ancestor (if any) must not be an inerted page element — the region is a
    // direct child of body, which is not inerted.
    expect(region.closest('[inert]')).toBeNull()

    // The screen reader still hears the status despite the page being inert.
    await waitForLiveText('Loading')
    expect(liveRegion().textContent).toBe('Loading')

    await toggleLoading(false)
    await waitForLiveText('Loading finished')
  })

  it('hides the spinner itself from the accessibility tree so only the status is announced', async () => {
    await toggleLoading(true)
    // The spinner has no accessible role/name of its own; hiding it avoids a spurious "loading"
    // node in the tree duplicating the polite announcement.
    const elementLoader = host.querySelector('.loader')
    expect(elementLoader).toBeTruthy()
    expect(elementLoader?.getAttribute('aria-hidden')).toBe('true')

    fixture.componentInstance.fullPage = true
    await toggleLoading(false)
    await toggleLoading(true)
    const fullPageRegion = document.querySelector('ocx-loading-indicator')
    expect(fullPageRegion).toBeTruthy()
    expect(fullPageRegion?.getAttribute('aria-hidden')).toBe('true')
  })
})
