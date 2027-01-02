import { ChangeDetectionStrategy, Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { LoadingIndicatorComponent } from '../components/loading-indicator/loading-indicator.component'
import {
  LoadingIndicatorA11y,
  buttonOf,
  loadingIndicatorTranslateProvider,
  mountLoadingIndicatorA11y,
  startLoading,
  stopLoading,
  unmount,
} from './loading-indicator.a11y.spec-setup'
import { LoadingIndicatorDirective } from './loading-indicator.directive'

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<div [ocxLoadingIndicator]="isLoading" [overlayFullPage]="true">Content</div>`,
})
class FullPageHostComponent {
  isLoading = false
}

function render(fixture: ComponentFixture<FullPageHostComponent>, isLoading: boolean) {
  fixture.componentInstance.isLoading = isLoading
  fixture.detectChanges()
}

function overlays(fixture: ComponentFixture<FullPageHostComponent>): NodeListOf<Element> {
  return (fixture.nativeElement as HTMLElement).querySelectorAll('.full-overlay')
}

describe('LoadingIndicatorDirective (full page overlay)', () => {
  let fixture: ComponentFixture<FullPageHostComponent>

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [LoadingIndicatorDirective, LoadingIndicatorComponent, FullPageHostComponent],
      providers: [loadingIndicatorTranslateProvider()],
    })
    fixture = TestBed.createComponent(FullPageHostComponent)
  })

  it('given a loading full page host when rendered then the full page overlay with a spinner is shown', () => {
    render(fixture, true)

    expect(fixture.nativeElement.querySelectorAll('.full-overlay > .overlay > span.loader')).toHaveLength(1)
  })

  it('given a host that is not loading when rendered then there is no overlay', () => {
    render(fixture, false)

    expect(overlays(fixture)).toHaveLength(0)
  })

  it('given a shown overlay when loading ends then the overlay is removed', () => {
    render(fixture, true)

    render(fixture, false)

    expect(overlays(fixture)).toHaveLength(0)
  })

  it('given a host that is not loading when loading starts then the overlay appears', () => {
    render(fixture, false)

    render(fixture, true)

    expect(overlays(fixture)).toHaveLength(1)
  })

  it('given a finished load when loading starts again then exactly one overlay is shown', () => {
    render(fixture, true)
    render(fixture, false)

    render(fixture, true)

    expect(overlays(fixture)).toHaveLength(1)
  })
})

describe('LoadingIndicatorDirective (full page host lifecycle)', () => {
  let context: LoadingIndicatorA11y

  beforeEach(() => {
    context = mountLoadingIndicatorA11y()
    context.setMode('full-page')
  })

  afterEach(() => {
    unmount(context)
  })

  it('given a loading page when the host is destroyed then the rest of the page is usable again', async () => {
    const sibling = context.page.appendChild(document.createElement('button'))
    await startLoading(context)

    context.fixture.destroy()

    expect(sibling.hasAttribute('inert')).toBe(false)
  })

  it('given a focused element that is removed while loading when loading ends then the host is focused', async () => {
    buttonOf(context, 'removable').focus()
    await startLoading(context)
    context.setShowInner(false)

    await stopLoading(context)

    expect(document.activeElement).toBe(context.host)
  })
})
