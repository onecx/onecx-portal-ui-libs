import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { AppStateServiceMock, provideAppStateServiceMock } from '@onecx/angular-integration-interface/mocks'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { TranslateService } from '@ngx-translate/core'
import { Observable, of, Subject } from 'rxjs'
import en from '../../../../assets/i18n/en.json'
import { PermissionService } from '../../services/permission.service'
import { PortalPageComponent } from './portal-page.component'

const warnings = vi.hoisted(() => vi.fn<(location: string, message: string) => void>())

vi.mock('../../utils/logger.utils', () => ({
  createLogger: (location: string) => ({
    warn: (message: string) => warnings(location, message),
    debug: () => undefined,
  }),
}))

const permissionService = { hasPermission: vi.fn<(key: string | string[]) => Observable<boolean>>() }

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [PortalPageComponent],
  template: `<ocx-portal-page [permission]="permission()"><div class="inner">Hello Content</div></ocx-portal-page>`,
})
class HostComponent {
  permission = signal('')
}

function render(permission: string): ComponentFixture<HostComponent> {
  TestBed.inject(TranslateService).use('en')
  const fixture = TestBed.createComponent(HostComponent)
  fixture.componentInstance.permission.set(permission)
  fixture.detectChanges()
  return fixture
}

function textOf(fixture: ComponentFixture<unknown>, selector: string): string | undefined {
  const element: HTMLElement = fixture.nativeElement
  return element.querySelector(selector)?.textContent?.trim()
}

beforeEach(() => {
  permissionService.hasPermission.mockReset()
  warnings.mockClear()
  TestBed.configureTestingModule({
    providers: [
      { provide: PermissionService, useValue: permissionService },
      provideAppStateServiceMock(),
      provideTranslateTestingService({ en }),
    ],
  })
})

describe('PortalPageComponent content', () => {
  it('given no permission, when rendered, then the content is shown without asking for permissions', () => {
    const fixture = render('')

    expect(textOf(fixture, '.inner')).toBe('Hello Content')
    expect(textOf(fixture, 'h1')).toBeUndefined()
    expect(permissionService.hasPermission).not.toHaveBeenCalled()
  })

  it('given a granted permission, when rendered, then the content is shown', () => {
    permissionService.hasPermission.mockReturnValue(of(true))

    const fixture = render('X')

    expect(textOf(fixture, '.inner')).toBe('Hello Content')
    expect(textOf(fixture, 'h1')).toBeUndefined()
    expect(permissionService.hasPermission).toHaveBeenCalledWith('X')
  })

  it('given a denied permission, when rendered, then the unauthorized message replaces the content', () => {
    permissionService.hasPermission.mockReturnValue(of(false))

    const fixture = render('TEST_PERMISSION')

    expect(textOf(fixture, 'h1')).toBe(en.OCX_PORTAL_PAGE.UNAUTHORIZED_TITLE)
    expect(textOf(fixture, 'span')).toBe('Missing permission key: TEST_PERMISSION')
    expect(textOf(fixture, '.inner')).toBeUndefined()
  })

  it('given an unanswered permission check, when rendered, then neither content nor message is shown', () => {
    permissionService.hasPermission.mockReturnValue(new Subject<boolean>())

    const fixture = render('X')

    expect(textOf(fixture, '.inner')).toBeUndefined()
    expect(textOf(fixture, 'h1')).toBeUndefined()
  })

  it('given a granted permission, when it changes to a denied one, then the message replaces the content', () => {
    permissionService.hasPermission.mockImplementation((key) => of(key === 'granted'))
    const fixture = render('granted')
    const before = textOf(fixture, '.inner')

    fixture.componentInstance.permission.set('denied')
    fixture.detectChanges()

    expect(before).toBe('Hello Content')
    expect(textOf(fixture, '.inner')).toBeUndefined()
    expect(textOf(fixture, 'h1')).toBe(en.OCX_PORTAL_PAGE.UNAUTHORIZED_TITLE)
  })
})

function initializePage(inputs: Record<string, string>) {
  const fixture = TestBed.createComponent(PortalPageComponent)
  Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value))
  fixture.detectChanges()
}

function publishedPages(): unknown[] {
  const pages: unknown[] = []
  TestBed.inject(AppStateServiceMock)
    .currentPage$.subscribe((page) => pages.push(page))
    .unsubscribe()
  return pages
}

describe('PortalPageComponent page information', () => {
  it('given all inputs, when initialized, then the page is published with them and the document path', () => {
    permissionService.hasPermission.mockReturnValue(of(true))
    const inputs = { helpArticleId: 'help', pageName: 'page', applicationId: 'app', permission: 'X' }

    initializePage(inputs)

    expect(publishedPages()).toStrictEqual([{ ...inputs, path: document.location.pathname }])
  })

  it('given no inputs, when initialized, then the page is published with empty values', () => {
    initializePage({})

    expect(publishedPages()).toStrictEqual([
      { path: document.location.pathname, helpArticleId: '', permission: '', pageName: '', applicationId: '' },
    ])
  })

  it('given no helpArticleId, when initialized, then a warning names it and the url', () => {
    initializePage({})

    expect(warnings.mock.calls).toEqual([
      [
        'PortalPageComponent',
        `ocx-portal-page on url ${location.pathname} does not have 'helpArticleId' set. Set to some unique string in order to support help management feature.`,
      ],
    ])
  })

  it('given a helpArticleId, when initialized, then no warning is logged', () => {
    initializePage({ helpArticleId: 'help' })

    expect(warnings).not.toHaveBeenCalled()
  })
})
