import { ChangeDetectionStrategy, Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { LiveAnnouncer } from '@angular/cdk/a11y'
import { By } from '@angular/platform-browser'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { TranslateService } from '@ngx-translate/core'
import { Subject } from 'rxjs'
import { LoadingIndicatorComponent } from '../components/loading-indicator/loading-indicator.component'
import { LoadingIndicatorDirective } from './loading-indicator.directive'
import * as loggerUtils from '../utils/logger.utils'

const TRANSLATIONS = {
  en: { OCX_LOADING_INDICATOR: { LOADING_STARTED: 'Loading', LOADING_FINISHED: 'Loading finished' } },
}

export function loadingIndicatorTranslateProvider() {
  return provideTranslateTestingService(TRANSLATIONS)
}

/**
 * Host under test for the specs that observe the page around the directive. `#host` sits inside a
 * `main` element next to the `#outside` button instead of being a direct child of `document.body`,
 * which is what a host looks like in a real application.
 */
@Component({
  selector: 'ocx-test-loading-a11y',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <main>
      <button id="outside">Outside</button>
      <div id="host" [ocxLoadingIndicator]="isLoading" [overlayFullPage]="fullPage">
        <button id="inside">Inside</button>
        @if (showInner) {
          <button id="removable">Removable</button>
        }
      </div>
    </main>
  `,
})
export class TestLoadingA11yComponent {
  isLoading = false
  fullPage = false
  showInner = true
}

/** Which of the two overlays the host renders: an element-local one or a full page overlay. */
export type LoadingIndicatorMode = 'element' | 'full-page'

export interface LoadingIndicatorA11y {
  readonly fixture: ComponentFixture<TestLoadingA11yComponent>
  readonly host: HTMLElement
  readonly announceSpy: jest.SpyInstance
  /**
   * Extra page container around the fixture, so a spec can add siblings of the host next to it.
   * The fixture starts directly inside it, as a nested micro-frontend shell would place it.
   */
  readonly page: HTMLElement
  setMode(mode: LoadingIndicatorMode): void
  setShowInner(showInner: boolean): void
}

/**
 * Configures TestBed, spies on the announcer and appends the component to a page container, because
 * the full-page inert walks the real page around the host. The container always goes straight into
 * `document.body`, so the host is never a direct child of `body` the way it would be in an app.
 */
export function mountLoadingIndicatorA11y(): LoadingIndicatorA11y {
  TestBed.configureTestingModule({
    declarations: [LoadingIndicatorDirective, LoadingIndicatorComponent, TestLoadingA11yComponent],
    providers: [loadingIndicatorTranslateProvider()],
  })
  TestBed.inject(TranslateService).use('en')
  const announceSpy = jest.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue()
  const fixture = TestBed.createComponent(TestLoadingA11yComponent)
  const page = appendToPage(document.createElement('div'))
  page.appendChild(fixture.nativeElement)
  fixture.detectChanges()
  return {
    fixture,
    host: fixture.nativeElement.querySelector('#host'),
    announceSpy,
    page,
    setMode: (mode: LoadingIndicatorMode) => render(fixture, { fullPage: mode === 'full-page' }),
    setShowInner: (showInner: boolean) => render(fixture, { showInner }),
  }
}

export function render(
  fixture: ComponentFixture<TestLoadingA11yComponent>,
  changes: Partial<Pick<TestLoadingA11yComponent, 'fullPage' | 'showInner' | 'isLoading'>>
) {
  Object.assign(fixture.componentInstance, changes)
  fixture.detectChanges()
}

export function loadInMode(context: LoadingIndicatorA11y, mode: LoadingIndicatorMode) {
  render(context.fixture, { isLoading: true, fullPage: mode === 'full-page' })
}

export function stopInMode(context: LoadingIndicatorA11y, mode: LoadingIndicatorMode) {
  render(context.fixture, { isLoading: false, fullPage: mode === 'full-page' })
}

/** Runs the change cycle, the directive's effect and the promise-chained announcements. */
export function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  return (async () => {
    fixture.detectChanges()
    await fixture.whenStable()
    await new Promise((resolve) => setTimeout(resolve))
  })()
}

export function startLoading(context: LoadingIndicatorA11y): Promise<void> {
  render(context.fixture, { isLoading: true })
  return settle(context.fixture)
}

export function stopLoading(context: LoadingIndicatorA11y): Promise<void> {
  render(context.fixture, { isLoading: false })
  return settle(context.fixture)
}

export function buttonOf(context: LoadingIndicatorA11y, id: string): HTMLButtonElement {
  return context.fixture.nativeElement.querySelector(`#${id}`)
}

export function fullPageOverlayOf(context: LoadingIndicatorA11y) {
  return context.fixture.debugElement.query(By.directive(LoadingIndicatorComponent))
}

export function fullPageOverlaysOf(context: LoadingIndicatorA11y) {
  return context.fixture.debugElement.queryAll(By.directive(LoadingIndicatorComponent))
}

export function unmount(context: LoadingIndicatorA11y): void {
  context.page.remove()
}

export function inertNodesOnThePage(): HTMLElement[] {
  return Array.from(document.body.children).filter(
    (node): node is HTMLElement => node instanceof HTMLElement && node.hasAttribute('inert')
  )
}

/** Hands out the `Subject` used for `LOADING_STARTED`, so a spec decides when that translation lands. */
export function deferStartTranslation(): { started: Subject<string> } {
  const translate = TestBed.inject(TranslateService)
  const started = new Subject<string>()
  const originalGet = translate.get.bind(translate)
  jest
    .spyOn(translate, 'get')
    .mockImplementation((key: string | string[], interpolateParams?: Record<string, any>) =>
      key === 'OCX_LOADING_INDICATOR.LOADING_STARTED' ? started : originalGet(key, interpolateParams)
    )
  return { started }
}

/**
 * Replaces the logger the directive is built with, the way the other specs in this library do, so a
 * spec observes a warning without reaching into the directive's private members.
 */
export function mockLoggerWarning(): jest.Mock {
  const warn = jest.fn()
  jest.spyOn(loggerUtils, 'createLogger').mockReturnValue({
    debug: jest.fn() as never,
    info: jest.fn() as never,
    warn: warn as never,
    error: jest.fn() as never,
  })
  return warn
}

export function appendToPage<T extends HTMLElement>(node: T): T {
  return document.body.appendChild(node)
}

export function inertDiv(): HTMLDivElement {
  const div = document.createElement('div')
  div.setAttribute('inert', '')
  return div
}

export function divWithClass(className: string): HTMLDivElement {
  const div = document.createElement('div')
  div.className = className
  return div
}
