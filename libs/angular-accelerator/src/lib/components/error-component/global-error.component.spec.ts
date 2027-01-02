import { ComponentFixture, TestBed } from '@angular/core/testing'
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { ButtonModule } from '@openng/optimus-ui/button'
import { GlobalErrorComponent } from './global-error.component'
import de from '../../../../assets/i18n/de.json'
import en from '../../../../assets/i18n/en.json'

describe('GlobalErrorComponent', () => {
  let fixture: ComponentFixture<GlobalErrorComponent>
  let query: Record<string, string>
  const navigateByUrl = vi.fn()

  beforeEach(async () => {
    query = {}
    navigateByUrl.mockReset()
    const snapshot = () => ({ queryParamMap: convertToParamMap(query) })
    await TestBed.configureTestingModule({
      declarations: [GlobalErrorComponent],
      imports: [ButtonModule, TranslateModule.forRoot()],
      providers: [
        { provide: Router, useValue: { navigateByUrl } },
        { provide: ActivatedRoute, useFactory: () => ({ snapshot: snapshot() }) },
      ],
    }).compileComponents()

    const translate = TestBed.inject(TranslateService)
    translate.setTranslation('de', de)
    translate.setTranslation('en', en)
  })

  afterEach(() => vi.restoreAllMocks())

  function render(params: Record<string, string> = {}, lang = 'en') {
    query = params
    TestBed.inject(TranslateService).use(lang)
    fixture = TestBed.createComponent(GlobalErrorComponent)
    fixture.detectChanges()
    return fixture.nativeElement as HTMLElement
  }

  const text = (selector: string) => fixture.nativeElement.querySelector(selector)?.textContent.trim()

  it('given the language English, when rendered, then the heading and the retry button are shown', () => {
    const element = render()

    expect(text('h1')).toBe('Error')
    expect(text('button')).toBe('Try again')
    expect(element.querySelectorAll('h1')).toHaveLength(1)
  })

  it('given the language German, when rendered, then no English text is shown', () => {
    render({}, 'de')

    expect(text('h1')).toBe('Fehler')
    expect(text('button')).toBe('Erneut versuchen')
  })

  it('given an error code in the query, when rendered, then the code is shown', () => {
    render({ err: 'E2002_TIMEOUT' })

    expect(text('.pages-detail')).toBe('E2002_TIMEOUT')
  })

  it.each<Record<string, string>>([{}, { err: '' }])(
    'given the query %o, when rendered, then the default error code is shown',
    (params) => {
      render(params)

      expect(text('.pages-detail')).toBe('E1001_FAILED_START')
    }
  )

  it('given a shown error code, when the parent removes it, then no code is shown', () => {
    render({ err: 'E2002_TIMEOUT' })

    fixture.componentRef.setInput('errCode', undefined)
    fixture.detectChanges()

    expect(text('.pages-detail')).toBe('')
  })

  it('given a return URL in the query, when going back, then the router navigates to it', () => {
    render({ return: '/orders' })

    fixture.componentInstance.onGoBack()

    expect(navigateByUrl.mock.calls).toStrictEqual([['/orders']])
  })

  it('given no return URL in the query, when going back, then the router navigates to the root', () => {
    render()

    fixture.componentInstance.onGoBack()

    expect(navigateByUrl.mock.calls).toStrictEqual([['/']])
  })

  it('given the return URL was removed, when going back, then only a later URL is navigated to', () => {
    render({ return: '/orders' })
    fixture.componentInstance.backUrl.set(undefined)
    fixture.componentInstance.onGoBack()
    fixture.componentInstance.backUrl.set('/later')

    fixture.componentInstance.onGoBack()

    expect(navigateByUrl.mock.calls).toStrictEqual([['/later']])
  })

  it('given the error page, when the retry button is clicked, then the browser page is reloaded', () => {
    const reload = vi.spyOn(window.location, 'reload').mockImplementation(() => undefined)
    const element = render()

    element.querySelector('button')?.click()

    expect(reload).toHaveBeenCalledOnce()
  })
})
