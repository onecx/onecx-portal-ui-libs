import { Component, ChangeDetectionStrategy } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { LoadingIndicatorComponent } from '../components/loading-indicator/loading-indicator.component'
import { LoadingIndicatorDirective } from './loading-indicator.directive'
import {
  LoadingIndicatorA11y,
  buttonOf,
  mountLoadingIndicatorA11y,
  startLoading,
  stopLoading,
  unmount,
} from './loading-indicator.a11y.spec-setup'

@Component({
  selector: 'ocx-test-element-size',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div [ocxLoadingIndicator]="isLoading" [overlayFullPage]="false" [isLoaderSmall]="isSmall">Content</div>
  `,
})
class TestElementSizeComponent {
  isLoading = false
  isSmall = true
}

describe('LoadingIndicatorDirective element loader', () => {
  let fixture: ComponentFixture<TestElementSizeComponent>
  let nativeElement: HTMLElement

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [LoadingIndicatorDirective, LoadingIndicatorComponent, TestElementSizeComponent],
      providers: [
        provideTranslateTestingService({
          en: { OCX_LOADING_INDICATOR: { LOADING_STARTED: 'Loading', LOADING_FINISHED: 'Loading finished' } },
        }),
      ],
    })
    fixture = TestBed.createComponent(TestElementSizeComponent)
    nativeElement = fixture.debugElement.query(By.directive(LoadingIndicatorDirective)).nativeElement
  })

  it('given the element loader is shown while loading, when isLoaderSmall changes, then exactly one loader exists with the matching size', () => {
    fixture.componentInstance.isLoading = true
    fixture.detectChanges()

    fixture.componentInstance.isSmall = false
    fixture.detectChanges()

    const loaders = nativeElement.querySelectorAll('.loader')
    expect(loaders).toHaveLength(1)
    expect(loaders[0].classList.contains('loader-small')).toBe(false)
  })

  it('given the element loader is shown while loading, when isLoaderSmall changes to small, then exactly one small loader exists', () => {
    fixture.componentInstance.isLoading = true
    fixture.componentInstance.isSmall = false
    fixture.detectChanges()

    fixture.componentInstance.isSmall = true
    fixture.detectChanges()

    const loaders = nativeElement.querySelectorAll('.loader')
    expect(loaders).toHaveLength(1)
    expect(loaders[0].classList.contains('loader-small')).toBe(true)
  })

  it('given the element loader is shown after isLoaderSmall changed, when loading stops, then no loader and no element-overlay class remain', () => {
    fixture.componentInstance.isLoading = true
    fixture.detectChanges()

    fixture.componentInstance.isSmall = false
    fixture.detectChanges()

    fixture.componentInstance.isLoading = false
    fixture.detectChanges()

    expect(nativeElement.querySelector('.loader')).toBeNull()
    expect(nativeElement.classList.contains('element-overlay')).toBe(false)
  })
})

describe('LoadingIndicatorDirective (focus around an element overlay)', () => {
  let context: LoadingIndicatorA11y

  beforeEach(() => {
    context = mountLoadingIndicatorA11y()
  })

  afterEach(() => {
    unmount(context)
  })

  it('given focus outside the host when it is lost during loading then the host does not take it', async () => {
    const outside = buttonOf(context, 'outside')
    outside.focus()
    await startLoading(context)
    outside.blur()

    await stopLoading(context)

    expect(document.activeElement).toBe(document.body)
  })

  it('given a focused element that is moved out of the host when loading ends then the host is focused', async () => {
    const inside = buttonOf(context, 'inside')
    inside.focus()
    await startLoading(context)
    context.page.appendChild(inside)
    inside.blur()

    await stopLoading(context)

    expect(document.activeElement).toBe(context.host)
  })
})
