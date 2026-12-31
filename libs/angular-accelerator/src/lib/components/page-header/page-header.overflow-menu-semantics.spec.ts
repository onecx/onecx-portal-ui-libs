import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import {
  AppStateServiceMock,
  provideAppStateServiceMock,
  provideUserServiceMock,
  UserServiceMock,
} from '@onecx/angular-integration-interface/mocks'
import { HAS_PERMISSION_CHECKER } from '@onecx/angular-utils'
import { MenuModule } from '@openng/optimus-ui/menu'
import { UserService } from '@onecx/angular-integration-interface'
import { ButtonModule } from '@openng/optimus-ui/button'
import { TooltipModule } from '@openng/optimus-ui/tooltip'
import { provideTranslateTestingService } from '../../../../testing'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { PageHeaderComponent } from './page-header.component'
import { DynamicPipe } from '../../pipes/dynamic.pipe'
import { provideRouter } from '@angular/router'
import { Component } from '@angular/core'

vi.setConfig({ testTimeout: 60000, hookTimeout: 60000 })

const OVERFLOW_ACTIONS = [
  { label: 'Overflow Action', show: 'asOverflow', actionCallback: () => undefined, permission: 'TEST#TEST_PERMISSION' },
]

@Component({ standalone: false, template: '' })
class TestRouteComponent {}

async function setupHeader() {
  await TestBed.configureTestingModule({
    declarations: [PageHeaderComponent, DynamicPipe, TestRouteComponent],
    imports: [MenuModule, ButtonModule, TooltipModule, AngularAcceleratorModule],
    providers: [
      provideTranslateTestingService({}),
      provideUserServiceMock(),
      provideHttpClient(withInterceptorsFromDi()),
      provideHttpClientTesting(),
      provideAppStateServiceMock(),
      { provide: HAS_PERMISSION_CHECKER, useExisting: UserService },
      provideRouter([{ path: '**', component: TestRouteComponent }]),
    ],
  }).compileComponents()

  TestBed.inject(UserServiceMock).permissionsTopic$.publish(['TEST#TEST_PERMISSION'])
  TestBed.inject(AppStateServiceMock).currentWorkspace$.publish({
    id: 'i-am-test-portal',
    portalName: 'test',
    workspaceName: 'test',
    baseUrl: '',
    microfrontendRegistrations: [],
  })

  const fixture: ComponentFixture<PageHeaderComponent> = TestBed.createComponent(PageHeaderComponent)
  fixture.componentRef.setInput('actions', OVERFLOW_ACTIONS as never)
  fixture.detectChanges()
  await fixture.whenStable()
  fixture.detectChanges()
  return fixture
}

// Review of #1903: the page-header overflow trigger is one of the sites that gained ARIA popup
// semantics. These specs open the real `@openng/optimus-ui` menu and resolve `aria-controls` against
// the live popup element instead of trusting the binding.
describe('page header overflow menu trigger semantics', () => {
  let fixture: ComponentFixture<PageHeaderComponent>

  beforeEach(async () => {
    fixture = await setupHeader()
  })

  const trigger = () => fixture.nativeElement.querySelector('#pageHeaderMenuButton') as HTMLButtonElement

  it('is a collapsed menu button before it is opened', () => {
    expect(trigger()).toBeTruthy()
    expect(trigger().getAttribute('aria-haspopup')).toBe('menu')
    expect(trigger().getAttribute('aria-expanded')).toBe('false')
    expect(trigger().getAttribute('aria-controls')).toBeNull()
    expect(document.querySelector('.p-menu-overlay[role="menu"]')).toBeNull()
  })

  it('expands while the real menu is open and controls that popup', () => {
    trigger().click()
    fixture.detectChanges()
    expect(trigger().getAttribute('aria-expanded')).toBe('true')
    const popup = document.getElementById(trigger().getAttribute('aria-controls')!)
    expect(popup).toBeTruthy()
    expect(popup!.classList.contains('p-menu-overlay')).toBe(true)
    expect(popup!.querySelectorAll('[role="menuitem"]')).toHaveLength(1)
  })

  it('collapses again when the menu closes and forgets the popup id', () => {
    trigger().click()
    fixture.detectChanges()
    trigger().click()
    fixture.detectChanges()
    expect(trigger().getAttribute('aria-expanded')).toBe('false')
    expect(trigger().getAttribute('aria-controls')).toBeNull()
    expect(document.querySelector('.p-menu-overlay[role="menu"]')).toBeNull()
  })
})
