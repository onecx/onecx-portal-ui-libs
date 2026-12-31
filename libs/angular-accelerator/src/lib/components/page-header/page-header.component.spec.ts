import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { TranslateService } from '@ngx-translate/core'
import { UserService } from '@onecx/angular-integration-interface'
import {
  AppStateServiceMock,
  provideAppStateServiceMock,
  provideUserServiceMock,
  UserServiceMock,
} from '@onecx/angular-integration-interface/mocks'
import { HAS_PERMISSION_CHECKER } from '@onecx/angular-utils'
import { MenuItem, OpenngIcons } from '@openng/optimus-ui/api'
import { BreadcrumbModule } from '@openng/optimus-ui/breadcrumb'
import { ButtonModule } from '@openng/optimus-ui/button'
import { MenuModule } from '@openng/optimus-ui/menu'
import { TooltipModule } from '@openng/optimus-ui/tooltip'
import { PageHeaderHarness, provideTranslateTestingService, TestbedHarnessEnvironment } from '../../../../testing'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { DynamicPipe } from '../../pipes/dynamic.pipe'
import { Action, ObjectDetailItem, ObjectDetailItemWithAction, PageHeaderComponent } from './page-header.component'
import type { DataAction } from '../../model/data-action'
import { provideRouter, Router } from '@angular/router'
import { BehaviorSubject, firstValueFrom, of } from 'rxjs'
import { BreadcrumbService } from '../../services/breadcrumb.service'
import { Component, Injectable, ChangeDetectionStrategy } from '@angular/core'
import { By } from '@angular/platform-browser'
import { expectNoAxeViolations } from '@onecx/angular-testing'
import { expectInstanceScopedIds } from '../../../../testing/instance-scoped-id'

export function provideBreadcrumbServiceMock() {
  return [BreadcrumbServiceMock, { provide: BreadcrumbService, useExisting: BreadcrumbServiceMock }]
}

@Injectable({ providedIn: 'root' })
export class BreadcrumbServiceMock {
  itemsHandler = of<MenuItem[]>([
    {
      label: 'Test breadcrumb from itemsHandler',
      show: 'always',
      routerLink: '/test-breadcrumb',
      permission: 'TEST#TEST_BREADCRUMB_PERMISSION',
    },
  ])

  generatedItemsSource = of<MenuItem[]>([
    {
      label: 'Test breadcrumb from generated source',
      show: 'always',
      routerLink: '/test-breadcrumb',
      permission: 'TEST#TEST_BREADCRUMB_PERMISSION',
    },
  ])

  generateBreadcrumbs() {
    return this.generatedItemsSource
  }
}

@Component({ standalone: false, changeDetection: ChangeDetectionStrategy.Eager, template: '' })
class TestRouteComponent {}

const mockActions: Action[] = [
  {
    label: 'My Test Action',
    show: 'always',
    actionCallback: () => {
      console.log('My Test Action')
    },
    permission: 'TEST#TEST_PERMISSION',
  },
  {
    label: 'My Test Overflow Action',
    show: 'asOverflow',
    actionCallback: () => {
      console.log('My Test Overflow Action')
    },
    permission: 'TEST#TEST_PERMISSION',
  },
  {
    label: 'My Test Overflow Disabled Action',
    show: 'asOverflow',
    actionCallback: () => {
      console.log('My Test Overflow Disabled Action')
    },
    permission: 'TEST#TEST_PERMISSION',
    disabled: true,
  },
]

describe('PageHeaderComponent', () => {
  let mockAppStateService: AppStateServiceMock
  let component: PageHeaderComponent
  let fixture: ComponentFixture<PageHeaderComponent>
  let pageHeaderHarness: PageHeaderHarness
  let userServiceMock: UserServiceMock
  let router: Router

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [PageHeaderComponent, PageHeaderComponent, DynamicPipe, TestRouteComponent],
      imports: [BreadcrumbModule, MenuModule, ButtonModule, TooltipModule, AngularAcceleratorModule],
      providers: [
        provideTranslateTestingService({
          en: require('./../../../../assets/i18n/en.json'),
          de: require('./../../../../assets/i18n/de.json'),
        }),
        provideUserServiceMock(),
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        provideAppStateServiceMock(),
        {
          provide: HAS_PERMISSION_CHECKER,
          useExisting: UserService,
        },
        provideRouter([{ path: '**', component: TestRouteComponent }]),
        provideBreadcrumbServiceMock(),
      ],
    }).compileComponents()

    mockAppStateService = TestBed.inject(AppStateServiceMock)
    userServiceMock = TestBed.inject(UserServiceMock)
    userServiceMock.permissionsTopic$.publish(['TEST#TEST_PERMISSION'])
    mockAppStateService.currentWorkspace$.publish({
      id: 'i-am-test-portal',
      portalName: 'test',
      workspaceName: 'test',
      baseUrl: '',
      microfrontendRegistrations: [],
    })
    router = TestBed.inject(Router)
  })

  beforeEach(async () => {
    fixture = TestBed.createComponent(PageHeaderComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
    pageHeaderHarness = await TestbedHarnessEnvironment.harnessForFixture(fixture, PageHeaderHarness)
    jest.restoreAllMocks()
  })

  it('should have no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement)
  })

  it('should create', async () => {
    expect(component).toBeTruthy()
    const pageHeaderWrapper = await pageHeaderHarness.getPageHeaderWrapperHarness()
    expect(pageHeaderWrapper).toBeTruthy()
  })

  it('should not override the visible name of breadcrumb links when manualBreadcrumbs is true', async () => {
    fixture = TestBed.createComponent(PageHeaderComponent)
    component = fixture.componentInstance
    fixture.componentRef.setInput('manualBreadcrumbs', true)

    fixture.detectChanges()
    await fixture.whenStable()
    pageHeaderHarness = await TestbedHarnessEnvironment.harnessForFixture(fixture, PageHeaderHarness)

    const breadcrumbItem = await pageHeaderHarness.getBreadcrumbItem('Test breadcrumb from itemsHandler')
    expect(breadcrumbItem).toBeTruthy()
    expect(await breadcrumbItem?.getText()).toContain('Test breadcrumb')
    expect(await breadcrumbItem?.getLinkAriaLabel()).toBeNull()
  })

  it('should not override the visible name of breadcrumb links when manualBreadcrumbs is false', async () => {
    fixture.componentRef.setInput('manualBreadcrumbs', false)

    fixture.detectChanges()
    await fixture.whenStable()

    const breadcrumbItem = await pageHeaderHarness.getBreadcrumbItem('Test breadcrumb from generated source')
    expect(breadcrumbItem).toBeTruthy()
    expect(await breadcrumbItem?.getLinkAriaLabel()).toBeNull()
  })

  it('should test if breadcrumb is not rendered when there are no breadcrumbs', async () => {
    component.breadcrumbs$ = of([])

    fixture.detectChanges()
    await fixture.whenStable()

    const breadcrumbItem = await pageHeaderHarness.getBreadcrumbItem('Test breadcrumb')
    expect(breadcrumbItem).toBeNull()
  })

  it('should set aria-current=page only on the last breadcrumb and follow changes after navigation', async () => {
    const items$ = new BehaviorSubject<MenuItem[]>([
      { label: 'First', routerLink: '/first' },
      { label: 'Second', routerLink: '/second' },
    ])
    component.breadcrumbs$ = items$
    await router.navigateByUrl('/second')

    fixture.detectChanges()
    await fixture.whenStable()
    fixture.detectChanges()
    let links = fixture.debugElement.queryAll(By.css('.p-breadcrumb-item .p-breadcrumb-item-link'))
    expect(links.map((l) => l.nativeElement.getAttribute('aria-current'))).toEqual([null, 'page'])
    expect(links.every((l) => !l.nativeElement.hasAttribute('aria-label'))).toBe(true)
    expect(links.map((l) => l.nativeElement.tagName)).toEqual(['A', 'A'])
    const home = fixture.debugElement.query(By.css('.p-breadcrumb-home-item a'))
    expect(home.attributes['aria-label']).toBeTruthy()

    items$.next([
      { label: 'First', routerLink: '/first' },
      { label: 'Second', routerLink: '/second' },
      { label: 'Third', routerLink: '/third' },
    ])
    await router.navigateByUrl('/third')
    fixture.detectChanges()
    await fixture.whenStable()
    fixture.detectChanges()
    links = fixture.debugElement.queryAll(By.css('.p-breadcrumb-item .p-breadcrumb-item-link'))
    expect(links.map((l) => l.nativeElement.getAttribute('aria-current'))).toEqual([null, null, 'page'])
  })

  it('should not set aria-current on a manual last breadcrumb whose routerLink does not match the current URL', async () => {
    component.breadcrumbs$ = of([
      { label: 'First', routerLink: '/first' },
      { label: 'Second', routerLink: '/second' },
    ])
    await router.navigateByUrl('/elsewhere')

    fixture.detectChanges()
    await fixture.whenStable()
    fixture.detectChanges()
    const links = fixture.debugElement.queryAll(By.css('.p-breadcrumb-item .p-breadcrumb-item-link'))
    expect(links.map((l) => l.nativeElement.getAttribute('aria-current'))).toEqual([null, null])
  })

  it("should check permissions and not render button that user isn't allowed to see", async () => {
    userServiceMock.permissionsTopic$.publish([])

    expect(await pageHeaderHarness.getInlineActionButtons()).toHaveLength(0)
    expect(await pageHeaderHarness.getOverflowActionMenuButton()).toBeNull()

    fixture.componentRef.setInput('actions', mockActions)

    expect(await pageHeaderHarness.getInlineActionButtons()).toHaveLength(0)
    expect(await pageHeaderHarness.getInlineActionButtonByLabel('My Test Action')).toBeFalsy()
    expect(await pageHeaderHarness.getOverFlowMenuItems()).toHaveLength(0)
    expect(await pageHeaderHarness.getElementByAriaLabel('More actions')).toBeFalsy()
  })

  it('should react to permission changes', async () => {
    expect(await pageHeaderHarness.getInlineActionButtons()).toHaveLength(0)
    expect(await pageHeaderHarness.getOverflowActionMenuButton()).toBeNull()

    fixture.componentRef.setInput('actions', mockActions)

    expect(await pageHeaderHarness.getInlineActionButtons()).toHaveLength(1)
    expect(await pageHeaderHarness.getInlineActionButtonByLabel('My Test Action')).toBeTruthy()
    await (await pageHeaderHarness.getOverflowActionMenuButton())?.click()
    expect(await pageHeaderHarness.getOverFlowMenuItems()).toHaveLength(2)
    expect(await pageHeaderHarness.getElementByAriaLabel('More actions')).toBeTruthy()

    userServiceMock.permissionsTopic$.publish([])

    expect(await pageHeaderHarness.getInlineActionButtons()).toHaveLength(0)
    expect(await pageHeaderHarness.getInlineActionButtonByLabel('My Test Action')).toBeFalsy()
    expect(await pageHeaderHarness.getOverFlowMenuItems()).toHaveLength(0)
    expect(await pageHeaderHarness.getElementByAriaLabel('More actions')).toBeFalsy()
  })

  it('should render inline actions buttons with icons', async () => {
    fixture.componentRef.setInput('actions', [
      {
        label: 'Action with left icon',
        show: 'always',
        actionCallback: () => {
          console.log('My Test Action')
        },
        permission: 'TEST#TEST_PERMISSION',
        icon: OpenngIcons.LOCK,
      },
      {
        label: 'Action with right icon',
        show: 'always',
        actionCallback: () => {
          console.log('My Test Action')
        },
        permission: 'TEST#TEST_PERMISSION',
        icon: OpenngIcons.LOCK,
        iconPos: 'right',
      },
    ])

    const inlineButtons = await pageHeaderHarness.getInlineActionButtons()
    expect(inlineButtons).toHaveLength(2)
    expect(await (await inlineButtons[0].getIconSpan())?.checkHasClass('p-button-icon-left')).toBeTruthy()
    expect(await (await inlineButtons[1].getIconSpan())?.checkHasClass('p-button-icon-right')).toBeTruthy()
  })

  it('should render inline actions buttons with icons', async () => {
    fixture.componentRef.setInput('actions', [
      {
        label: 'Action with left icon',
        show: 'always',
        actionCallback: () => {
          console.log('My Test Action')
        },
        permission: 'TEST#TEST_PERMISSION',
        icon: OpenngIcons.LOCK,
      },
      {
        label: 'Action with right icon',
        show: 'always',
        actionCallback: () => {
          console.log('My Test Action')
        },
        permission: 'TEST#TEST_PERMISSION',
        icon: OpenngIcons.LOCK,
        iconPos: 'right',
      },
    ])

    const inlineButtons = await pageHeaderHarness.getInlineActionButtons()
    expect(inlineButtons).toHaveLength(2)
    expect(await (await inlineButtons[0].getIconSpan())?.checkHasClass('p-button-icon-left')).toBeTruthy()
    expect(await (await inlineButtons[1].getIconSpan())?.checkHasClass('p-button-icon-right')).toBeTruthy()
  })

  it('should show a loading spinner when action is loading', async () => {
    const mockFn = jest.fn()

    fixture.componentRef.setInput('actions', [
      {
        label: 'My Test Loading Action',
        show: 'always',
        actionCallback: mockFn,
        permission: 'TEST#TEST_PERMISSION',
        loading: true,
      },
    ])

    const loadingActionElement = await pageHeaderHarness.getInlineActionButtonByLabel('My Test Loading Action')
    expect(loadingActionElement).toBeTruthy()
    expect(await loadingActionElement?.getLoadingIcon()).toBeTruthy()
    await loadingActionElement?.click()
    expect(mockFn).not.toHaveBeenCalled()
  })

  it('should navigate when inline action has string routerLink', async () => {
    const spy = jest.spyOn(router, 'navigate').mockResolvedValue(true)

    await component.onActionClick({
      label: 'Inline action with routerLink',
      show: 'always',
      routerLink: '/inline',
      permission: 'TEST#TEST_PERMISSION',
      icon: OpenngIcons.MAP,
    })

    expect(spy).toHaveBeenCalledWith(['/inline'])
  })

  it('should render overflow action button with routerLink', async () => {
    jest.spyOn(console, 'log')

    fixture.componentRef.setInput('actions', [
      {
        label: 'Overflow action with routerLink',
        show: 'asOverflow',
        routerLink: '/overflow',
        permission: 'TEST#TEST_PERMISSION',
        icon: OpenngIcons.MAP,
      },
    ])

    const menuOverflowButton = await pageHeaderHarness.getOverflowActionMenuButton()
    expect(menuOverflowButton).toBeTruthy()
    await menuOverflowButton?.click()
    const menuItems = await pageHeaderHarness.getOverFlowMenuItems()
    expect(menuItems.length).toBe(1)

    await menuItems[0]?.selectItem()
    expect(router.url).toBe('/overflow')
    expect(console.log).not.toHaveBeenCalledWith('My routing Action')
  })

  it('should handle routerLink as function returning string', async () => {
    const spy = jest.spyOn(router, 'navigate').mockResolvedValue(true)
    const routerLinkFunction = jest.fn(() => '/function-link')

    fixture.componentRef.setInput('actions', [
      {
        label: 'Action with function routerLink',
        show: 'always',
        routerLink: routerLinkFunction,
        permission: 'TEST#TEST_PERMISSION',
      },
    ])

    const inlineButton = await pageHeaderHarness.getInlineActionButtonByLabel('Action with function routerLink')
    await inlineButton?.click()

    expect(routerLinkFunction).toHaveBeenCalledTimes(1)
    expect(spy).toHaveBeenCalledWith(['/function-link'])
  })

  it('should handle routerLink as function returning Promise<string>', async () => {
    const spy = jest.spyOn(router, 'navigate').mockResolvedValue(true)
    const routerLinkPromiseFunction = jest.fn(() => Promise.resolve('/promise-function-link'))

    fixture.componentRef.setInput('actions', [
      {
        label: 'Action with promise function routerLink',
        show: 'always',
        routerLink: routerLinkPromiseFunction,
        permission: 'TEST#TEST_PERMISSION',
      },
    ])

    const inlineButton = await pageHeaderHarness.getInlineActionButtonByLabel('Action with promise function routerLink')
    await inlineButton?.click()

    expect(routerLinkPromiseFunction).toHaveBeenCalledTimes(1)
    expect(spy).toHaveBeenCalledWith(['/promise-function-link'])
  })

  it('should handle routerLink as Promise<string>', async () => {
    const spy = jest.spyOn(router, 'navigate').mockResolvedValue(true)

    fixture.componentRef.setInput('actions', [
      {
        label: 'Action with promise routerLink',
        show: 'always',
        routerLink: Promise.resolve('/promise-link'),
        permission: 'TEST#TEST_PERMISSION',
      },
    ])

    const inlineButton = await pageHeaderHarness.getInlineActionButtonByLabel('Action with promise routerLink')
    await inlineButton?.click()

    expect(spy).toHaveBeenCalledWith(['/promise-link'])
  })

  it('should handle overflow action with function routerLink', async () => {
    const spy = jest.spyOn(router, 'navigate').mockResolvedValue(true)
    const routerLinkFunction = jest.fn(() => '/overflow-function')

    fixture.componentRef.setInput('actions', [
      {
        label: 'Overflow function routerLink',
        show: 'asOverflow',
        routerLink: routerLinkFunction,
        permission: 'TEST#TEST_PERMISSION',
      },
    ])

    const menuOverflowButton = await pageHeaderHarness.getOverflowActionMenuButton()
    await menuOverflowButton?.click()

    const menuItems = await pageHeaderHarness.getOverFlowMenuItems()
    await menuItems[0]?.selectItem()

    expect(routerLinkFunction).toHaveBeenCalledTimes(1)
    expect(spy).toHaveBeenCalledWith(['/overflow-function'])
  })

  it('should prioritize routerLink over actionCallback when both are provided', async () => {
    const spy = jest.spyOn(router, 'navigate').mockResolvedValue(true)
    const callbackSpy = jest.fn()

    await component.onActionClick({
      label: 'Action with routerLink and callback',
      show: 'always',
      actionCallback: callbackSpy,
      routerLink: '/prioritized-link',
      permission: 'TEST#TEST_PERMISSION',
    })

    expect(spy).toHaveBeenCalledWith(['/prioritized-link'])
    expect(callbackSpy).not.toHaveBeenCalled()
  })

  it('should prioritize routerLink over actionCallback in overflow menu when both are provided', async () => {
    const callbackSpy = jest.fn()

    fixture.componentRef.setInput('actions', [
      {
        label: 'Overflow with routerLink and callback',
        show: 'asOverflow',
        actionCallback: callbackSpy,
        routerLink: '/overflow-prioritized',
        permission: 'TEST#TEST_PERMISSION',
      },
    ])

    const menuOverflowButton = await pageHeaderHarness.getOverflowActionMenuButton()
    await menuOverflowButton?.click()

    const menuItems = await pageHeaderHarness.getOverFlowMenuItems()
    await menuItems[0]?.selectItem()

    expect(router.url).toBe('/overflow-prioritized')
    expect(callbackSpy).not.toHaveBeenCalled()
  })

  it('should execute actionCallback when no routerLink is provided', async () => {
    const spy = jest.spyOn(router, 'navigate').mockResolvedValue(true)
    const callbackSpy = jest.fn()

    fixture.componentRef.setInput('actions', [
      {
        label: 'Action with callback only',
        show: 'always',
        actionCallback: callbackSpy,
        permission: 'TEST#TEST_PERMISSION',
      },
    ])

    const inlineButton = await pageHeaderHarness.getInlineActionButtonByLabel('Action with callback only')
    await inlineButton?.click()

    expect(spy).not.toHaveBeenCalled()
    expect(callbackSpy).toHaveBeenCalledTimes(1)
  })

  it('should navigate via routerLink when no actionCallback is provided', async () => {
    const spy = jest.spyOn(router, 'navigate').mockResolvedValue(true)

    await component.onActionClick({
      label: 'Action with routerLink only',
      show: 'always',
      routerLink: '/routerlink-only',
      permission: 'TEST#TEST_PERMISSION',
    })

    expect(spy).toHaveBeenCalledWith(['/routerlink-only'])
  })

  it('should navigate via routerLink in overflow menu when no actionCallback is provided', async () => {
    fixture.componentRef.setInput('actions', [
      {
        label: 'Overflow with routerLink only',
        show: 'asOverflow',
        routerLink: '/overflow-routerlink-only',
        permission: 'TEST#TEST_PERMISSION',
      },
    ])

    const menuOverflowButton = await pageHeaderHarness.getOverflowActionMenuButton()
    await menuOverflowButton?.click()

    const menuItems = await pageHeaderHarness.getOverFlowMenuItems()
    await menuItems[0]?.selectItem()

    expect(router.url).toBe('/overflow-routerlink-only')
  })

  it('should render objectDetails as object info in the page header', async () => {
    const objectDetailsWithoutIcons = [
      {
        label: 'Venue',
        value: 'AIE Munich',
      },
      {
        label: 'Status',
        value: 'Confirmed',
      },
    ]
    expect((await pageHeaderHarness.getObjectInfos()).length).toEqual(0)

    fixture.componentRef.setInput('objectDetails', objectDetailsWithoutIcons)

    expect((await pageHeaderHarness.getObjectInfos()).length).toEqual(2)

    const firstDetail = await pageHeaderHarness.getObjectInfoByLabel('Venue')
    expect(await firstDetail?.getLabel()).toEqual('Venue')
    expect(await firstDetail?.getValue()).toEqual('AIE Munich')
    expect(await firstDetail?.getIcon()).toBeUndefined()
    const secondDetail = await pageHeaderHarness.getObjectInfoByLabel('Status')
    expect(await secondDetail?.getLabel()).toEqual('Status')
    expect(await secondDetail?.getValue()).toEqual('Confirmed')
    expect(await secondDetail?.getIcon()).toBeUndefined()
  })

  it('should render objectDetails with icons as object info in the page header', async () => {
    const objectDetailsWithIcons: ObjectDetailItem[] = [
      {
        label: 'Venue',
        value: 'AIE Munich',
      },
      {
        label: 'Status',
        value: 'Confirmed',
        icon: OpenngIcons.CHECK,
      },
      {
        label: 'Done?',
        icon: OpenngIcons.EXCLAMATION_CIRCLE,
      },
      {
        label: 'Empty',
      },
    ]
    expect((await pageHeaderHarness.getObjectInfos()).length).toEqual(0)

    fixture.componentRef.setInput('objectDetails', objectDetailsWithIcons)

    expect((await pageHeaderHarness.getObjectInfos()).length).toEqual(4)
    const firstDetail = await pageHeaderHarness.getObjectInfoByLabel('Venue')
    expect(await firstDetail?.getLabel()).toEqual('Venue')
    expect(await firstDetail?.getValue()).toEqual('AIE Munich')
    expect(await firstDetail?.getIcon()).toBeUndefined()
    const secondDetail = await pageHeaderHarness.getObjectInfoByLabel('Status')
    expect(await secondDetail?.getLabel()).toEqual('Status')
    expect(await secondDetail?.getValue()).toEqual('Confirmed')
    expect(await secondDetail?.getIcon()).toEqual(OpenngIcons.CHECK)
    const thirdDetail = await pageHeaderHarness.getObjectInfoByLabel('Done?')
    expect(await thirdDetail?.getLabel()).toEqual('Done?')
    expect(await thirdDetail?.getValue()).toEqual('')
    expect(await thirdDetail?.getIcon()).toEqual(OpenngIcons.EXCLAMATION_CIRCLE)
    const fourthDetail = await pageHeaderHarness.getObjectInfoByLabel('Empty')
    expect(await fourthDetail?.getLabel()).toEqual('Empty')
    expect(await fourthDetail?.getValue()).toBeUndefined()
    expect(await fourthDetail?.getIcon()).toBeUndefined()
  })

  it('should use styles to render objectDetails in the page header', async () => {
    const objectDetailsWithIcons: ObjectDetailItem[] = [
      {
        label: 'Venue',
        value: 'AIE Munich',
        valueCssClass: 'bg-green-400 text-white',
      },
    ]
    expect((await pageHeaderHarness.getObjectInfos()).length).toEqual(0)

    fixture.componentRef.setInput('objectDetails', objectDetailsWithIcons)

    expect((await pageHeaderHarness.getObjectInfos()).length).toEqual(1)
    const firstDetail = await pageHeaderHarness.getObjectInfoByLabel('Venue')
    const firstDetailStyles = await firstDetail?.getValueStyles()
    expect(firstDetailStyles?.includes('bg-green-400')).toBeTruthy()
    expect(firstDetailStyles?.includes('text-white')).toBeTruthy()
  })

  it('should render a long unbroken objectDetail value in a wrappable container instead of forcing max-content width', async () => {
    const longValue = 'A'.repeat(40)
    fixture.componentRef.setInput('objectDetails', [{ label: 'Identifier', value: longValue }])

    const detail = await pageHeaderHarness.getObjectInfoByLabel('Identifier')
    expect(await detail?.getValue()).toEqual(longValue)

    const valueElement: HTMLElement = fixture.debugElement.query(By.css('[name="object-detail-value"]')).nativeElement
    expect(valueElement.classList).toContain('object-detail-value')
    expect(valueElement.classList).not.toContain('w-max')
  })

  it('should show overflow actions when menu overflow button clicked', async () => {
    fixture.componentRef.setInput('actions', mockActions)

    fixture.detectChanges()
    await fixture.whenStable()

    const menuOverflowButton = await pageHeaderHarness.getOverflowActionMenuButton()

    expect(menuOverflowButton).toBeTruthy()
    await menuOverflowButton?.click()

    const menuItems = await pageHeaderHarness.getOverFlowMenuItems()
    expect(menuItems.length).toBe(2)
    expect(await menuItems[0].getText()).toBe('My Test Overflow Action')
    expect(await menuItems[1].getText()).toBe('My Test Overflow Disabled Action')
  })

  it('should use provided action callback on overflow button click', async () => {
    jest.spyOn(console, 'log')

    fixture.componentRef.setInput('actions', mockActions)

    fixture.detectChanges()
    await fixture.whenStable()

    const menuOverflowButton = await pageHeaderHarness.getOverflowActionMenuButton()

    expect(menuOverflowButton).toBeTruthy()
    await menuOverflowButton?.click()

    const menuItems = await pageHeaderHarness.getOverFlowMenuItems()
    expect(menuItems.length).toBe(2)
    const enabledActionElement = await menuItems[0].host()
    expect(await enabledActionElement.hasClass('p-disabled')).toBe(false)
    await enabledActionElement.click()
    expect(console.log).toHaveBeenCalledWith('My Test Overflow Action')
  })

  it('should disable overflow button when action is disabled', async () => {
    jest.spyOn(console, 'log')

    fixture.componentRef.setInput('actions', mockActions)

    fixture.detectChanges()
    await fixture.whenStable()

    const menuOverflowButton = await pageHeaderHarness.getOverflowActionMenuButton()
    expect(menuOverflowButton).toBeTruthy()
    await menuOverflowButton?.click()

    const overFlowMenuItems = await pageHeaderHarness.getOverFlowMenuItems()

    expect(overFlowMenuItems).toBeTruthy()
    expect(overFlowMenuItems?.length).toBe(2)

    const disabledMenuItem = overFlowMenuItems[1]
    expect(disabledMenuItem).toBeTruthy()

    await disabledMenuItem.selectItem()
    expect(console.log).not.toHaveBeenCalledWith('My Test Overflow Disabled Action')
  })

  it('should render labelTooltipKey, valueTooltipKey, and actionItemTooltipKey as translated tooltips when language is changed', async () => {
    const translate = TestBed.inject(TranslateService)

    translate.setTranslation(
      'en',
      {
        LABEL_TOOLTIP_KEY: 'Label Tooltip Key EN',
        VALUE_TOOLTIP_KEY: 'Value Tooltip Key EN',
        ACTION_TOOLTIP_KEY: 'Action Tooltip Key EN',
      },
      true
    )
    translate.setTranslation(
      'de',
      {
        LABEL_TOOLTIP_KEY: 'Label Tooltip Key DE',
        VALUE_TOOLTIP_KEY: 'Value Tooltip Key DE',
        ACTION_TOOLTIP_KEY: 'Action Tooltip Key DE',
      },
      true
    )
    translate.use('en')

    fixture.componentRef.setInput('objectDetails', [
      {
        label: 'Venue',
        value: 'AIE Munich',
        labelTooltipKey: 'LABEL_TOOLTIP_KEY',
        valueTooltipKey: 'VALUE_TOOLTIP_KEY',
        actionItemTooltipKey: 'ACTION_TOOLTIP_KEY',
        actionItemIcon: 'pi pi-copy',
        actionItemAriaLabelKey: 'ACTION_TOOLTIP_KEY',
        actionItemCallback: () => {
          console.log('Action!')
        },
      },
    ])
    fixture.detectChanges()

    const objectInfo = (await pageHeaderHarness.getObjectInfos())[0]

    expect(await objectInfo.getLabelTooltipContent()).toBe('Label Tooltip Key EN')
    expect(await objectInfo.getValueTooltipContent()).toBe('Value Tooltip Key EN')
    expect(await objectInfo.getActionItemTooltipContent()).toBe('Action Tooltip Key EN')

    translate.use('de')
    await fixture.whenStable()
    fixture.detectChanges()

    expect(await objectInfo.getLabelTooltipContent()).toBe('Label Tooltip Key DE')
    expect(await objectInfo.getValueTooltipContent()).toBe('Value Tooltip Key DE')
    expect(await objectInfo.getActionItemTooltipContent()).toBe('Action Tooltip Key DE')
  })

  it('should fallback to empty string if *Key properties are not provided', async () => {
    fixture.componentRef.setInput('objectDetails', [
      {
        label: 'Venue',
        value: 'AIE Munich',
        actionItemIcon: 'pi pi-copy',
        actionItemAriaLabelKey: 'ACTION_TOOLTIP_KEY',
        actionItemCallback: () => {
          console.log('Action!')
        },
      },
    ])
    fixture.detectChanges()

    const objectInfo = (await pageHeaderHarness.getObjectInfos())[0]

    //tooltips should not be initialise for undefined keys
    expect(await objectInfo.getLabelTooltipContent()).toBeNull()
    expect(await objectInfo.getValueTooltipContent()).toBeNull()
    expect(await objectInfo.getActionItemTooltipContent()).toBeNull()
  })

  it('should scope action ids per instance', async () => {
    const actionsWithIds: Action[] = [
      { id: 'inlineAction', label: 'Inline', show: 'always', actionCallback: () => undefined },
      { id: 'overflowAction', label: 'Overflow', show: 'asOverflow', actionCallback: () => undefined },
      { label: 'Overflow without id', show: 'asOverflow', actionCallback: () => undefined },
    ]
    const second = TestBed.createComponent(PageHeaderComponent)
    for (const f of [fixture, second]) {
      f.componentRef.setInput('actions', actionsWithIds)
      f.detectChanges()
      await f.whenStable()
      f.detectChanges()
    }

    expect(component.scopedActionId(undefined)).toBeUndefined()
    expect(fixture.nativeElement.querySelector('#inlineAction')).not.toBeNull()
    expect(second.nativeElement.querySelector('#inlineAction-1')).not.toBeNull()
    expect(second.nativeElement.querySelector('#inlineAction')).toBeNull()
    const secondOverflowItems = await firstValueFrom(second.componentInstance.overflowActions$)
    expect(secondOverflowItems.map((item) => item.id)).toEqual(['overflowAction-1', undefined])
    expect((await firstValueFrom(component.overflowActions$))[0].id).toBe('overflowAction')
    expectInstanceScopedIds([fixture.nativeElement, second.nativeElement])
  })

  describe('layout classes', () => {
    it('should use the default object panel and object info layout when grid view is not set', () => {
      expect(component.objectPanelLayoutClasses()).toBe('flex flex-col gap-y-2 md:flex-row md:justify-between')
      expect(component.objectInfoLayoutClasses()).toBe('flex flex-row md:flex-col md:items-center md:gap-2')
    })

    it('should use grid layout classes when grid view is enabled', () => {
      fixture.componentRef.setInput('enableGridView', true)
      expect(component.objectPanelLayoutClasses()).toBe('grid grid-cols-12 gap-y-2 m-0')
      expect(component.objectInfoLayoutClasses()).toBe(
        'col-span-12 flex gap-4 md:col-span-6 items-center p-0 lg:col-span-4'
      )
    })

    it('should divide 12 by the grid column count when gridLayoutDesktopColumns is set', () => {
      fixture.componentRef.setInput('enableGridView', true)
      fixture.componentRef.setInput('gridLayoutDesktopColumns', 6)
      expect(component.objectInfoLayoutClasses()).toContain('lg:col-span-2')
    })

    it('should use column layout classes when grid view is disabled', () => {
      fixture.componentRef.setInput('enableGridView', false)
      expect(component.objectPanelLayoutClasses()).toBe('flex flex-row justify-between overflow-x-auto')
      expect(component.objectInfoLayoutClasses()).toBe('flex flex-col items-center gap-2 min-w-[120px]')
    })
  })

  describe('onAction and image error', () => {
    it('should emit save for the save action and do nothing for unknown actions', () => {
      const saveSpy = jest.fn()
      component.save.subscribe(saveSpy)

      component.onAction('save')
      expect(saveSpy).toHaveBeenCalledTimes(1)

      component.onAction('unknown')
      expect(saveSpy).toHaveBeenCalledTimes(1)
    })

    it('should hide the figure image after an image load error', async () => {
      fixture.componentRef.setInput('figureImage', 'assets/x.png')
      fixture.detectChanges()
      await fixture.whenStable()
      expect(fixture.nativeElement.querySelector('.figure img')).toBeTruthy()

      component.handleImageError()
      fixture.detectChanges()
      await fixture.whenStable()
      expect(component.figureImageLoadError()).toBe(true)
      expect(fixture.nativeElement.querySelector('.figure img')).toBeFalsy()
    })
  })

  describe('conditional actions', () => {
    it('should filter inline actions by showCondition when conditional is set', async () => {
      fixture.componentRef.setInput('actions', [
        { id: 'c1', label: 'Shown', show: 'always', conditional: true, showCondition: true },
        { id: 'c2', label: 'Hidden', show: 'always', conditional: true, showCondition: false },
        { id: 'c3', label: 'Always', show: 'always' },
      ])
      fixture.detectChanges()
      await fixture.whenStable()

      expect(await pageHeaderHarness.getInlineActionButtonByLabel('Shown')).toBeTruthy()
      expect(await pageHeaderHarness.getInlineActionButtonByLabel('Hidden')).toBeFalsy()
      expect(await pageHeaderHarness.getInlineActionButtonByLabel('Always')).toBeTruthy()
    })

    it('should filter overflow actions by showCondition when conditional is set', async () => {
      fixture.componentRef.setInput('actions', [
        { id: 'c1', label: 'Shown', show: 'asOverflow', conditional: true, showCondition: true },
        { id: 'c2', label: 'Hidden', show: 'asOverflow', conditional: true, showCondition: false },
        { id: 'c3', label: 'Always', show: 'asOverflow' },
      ])
      fixture.detectChanges()
      await fixture.whenStable()

      const menuOverflowButton = await pageHeaderHarness.getOverflowActionMenuButton()
      expect(menuOverflowButton).toBeTruthy()
      await menuOverflowButton?.click()

      const menuItems = await pageHeaderHarness.getOverFlowMenuItems()
      expect(await menuItems[0].getText()).toBe('Shown')
      expect(await menuItems[1].getText()).toBe('Always')
      expect(menuItems).toHaveLength(2)
    })

    it('should translate an overflow action label from labelKey', async () => {
      const translate = TestBed.inject(TranslateService)
      translate.setTranslation('en', { OVERFLOW_KEY: 'Translated overflow' })
      translate.use('en')

      fixture.componentRef.setInput('actions', [{ id: 'lk', labelKey: 'OVERFLOW_KEY', show: 'asOverflow' }])
      fixture.detectChanges()
      await fixture.whenStable()

      const menuOverflowButton = await pageHeaderHarness.getOverflowActionMenuButton()
      expect(menuOverflowButton).toBeTruthy()
      await menuOverflowButton?.click()

      const menuItems = await pageHeaderHarness.getOverFlowMenuItems()
      expect(menuItems).toHaveLength(1)
      expect(await menuItems[0].getText()).toBe('Translated overflow')
    })
  })

  describe('accessible names', () => {
    const cb = () => undefined
    let warnSpy: jest.SpyInstance

    beforeEach(() => {
      warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined)
    })
    afterEach(() => warnSpy.mockRestore())

    // The base literal always carries `actionItemCallback`, so the spread must yield an
    // `ObjectDetailItemWithAction`. The details leave `actionItemAriaLabelKey` out on purpose to
    // exercise the component's fallback chain, which no v9 application can reach because the
    // union requires the key; the cast is what makes that unreachable state testable.
    type ActionButtonNameDetails = Partial<ObjectDetailItemWithAction>
    async function actionButtonName(details: ActionButtonNameDetails): Promise<string | null | undefined> {
      fixture.componentRef.setInput('objectDetails', [
        {
          label: 'Venue',
          value: 'AIE',
          actionItemIcon: 'pi pi-copy',
          actionItemCallback: cb,
          ...details,
        } as ObjectDetailItemWithAction,
      ])
      fixture.detectChanges()
      const btn: HTMLElement = fixture.nativeElement.querySelector('[name="object-detail-value"] button')
      return btn.getAttribute('aria-label')
    }

    it('should resolve the object detail action name by key, label, tooltip key, then detail label', async () => {
      const translate = TestBed.inject(TranslateService)
      translate.setTranslation('en', { ARIA: 'Aria key', TIP: 'Tip key' })
      translate.use('en')
      expect(
        await actionButtonName({
          actionItemAriaLabelKey: 'ARIA',
          actionItemAriaLabel: 'Aria',
          actionItemTooltipKey: 'TIP',
        })
      ).toBe('Aria key')
      expect(await actionButtonName({ actionItemAriaLabel: 'Aria', actionItemTooltipKey: 'TIP' })).toBe('Aria')
      expect(await actionButtonName({ actionItemTooltipKey: 'TIP' })).toBe('Tip key')
      expect(warnSpy.mock.calls.filter(([m]) => String(m).startsWith('ocx-page-header'))).toHaveLength(0)
    })

    it('should fall back to the detail label with a dev warning and never expose the icon class', async () => {
      const name = await actionButtonName({})
      expect(name).toBe('Venue')
      expect(name).not.toContain('pi pi-')
      expect(name).not.toContain('button for')
      expect(warnSpy.mock.calls.filter(([m]) => String(m).startsWith('ocx-page-header'))).toHaveLength(1)
    })

    it('should render the object detail action button at least 24x24 px via the min-size class', async () => {
      await actionButtonName({})
      const btn: HTMLElement = fixture.nativeElement.querySelector('[name="object-detail-value"] button')
      expect(btn.classList.contains('object-info-action-button')).toBe(true)
    })

    it('should let a visible label win over title and ariaLabel on inline actions', async () => {
      fixture.componentRef.setInput('actions', [
        { id: 'a1', label: 'Save', title: 'Persist', ariaLabel: 'Store it', show: 'always', actionCallback: cb },
      ])
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
      const btn: HTMLElement = fixture.nativeElement.querySelector('#a1 button, button#a1')
      expect(btn.getAttribute('aria-label')).toBeNull()
      expect(btn.textContent).toContain('Save')
    })

    it('should name icon-only inline actions by ariaLabel, then title', async () => {
      fixture.componentRef.setInput('actions', [
        { id: 'a1', icon: 'pi pi-lock', title: 'Title', ariaLabel: 'Aria', show: 'always', actionCallback: cb },
        { id: 'a2', icon: 'pi pi-lock', title: 'Title only', show: 'always', actionCallback: cb },
      ])
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
      expect(fixture.nativeElement.querySelector('#a1 button, button#a1').getAttribute('aria-label')).toBe('Aria')
      expect(fixture.nativeElement.querySelector('#a2 button, button#a2').getAttribute('aria-label')).toBe('Title only')
    })

    it('should resolve inline action names from translation keys and fall back through the chain', async () => {
      const translate = TestBed.inject(TranslateService)
      translate.setTranslation('en', { LBL: 'Visible', ARIA: 'Hello {{name}}', TITLE: 'Title key' })
      translate.use('en')
      expect(component.getInlineActionAriaLabel({ labelKey: 'LBL', ariaLabel: 'x' } as Action)).toBeUndefined()
      expect(component.getInlineActionAriaLabel({} as Action)).toBeUndefined()
      expect(component.getInlineActionAriaLabel({ titleKey: 'TITLE' } as Action)).toEqual({ key: 'TITLE' })

      fixture.componentRef.setInput('actions', [
        {
          id: 'a1',
          icon: 'pi pi-lock',
          ariaLabelKey: { key: 'ARIA', parameters: { name: 'World' } },
          show: 'always',
          actionCallback: cb,
        },
        { id: 'a2', icon: 'pi pi-lock', titleKey: 'TITLE', show: 'always', actionCallback: cb },
      ])
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
      expect(fixture.nativeElement.querySelector('#a1 button, button#a1').getAttribute('aria-label')).toBe(
        'Hello World'
      )
      expect(fixture.nativeElement.querySelector('#a2 button, button#a2').getAttribute('aria-label')).toBe('Title key')
    })

    it('should fall back to the accessible name chain for icon-only overflow actions without a label', async () => {
      const translate = TestBed.inject(TranslateService)
      translate.setTranslation('en', { ARIA_KEY: 'Aria from key', TITLE_KEY: 'Title from key' })
      translate.use('en')

      fixture.componentRef.setInput('actions', [
        { id: 'ov1', icon: 'pi pi-lock', ariaLabel: 'Aria', show: 'asOverflow', actionCallback: cb },
        { id: 'ov2', icon: 'pi pi-lock', title: 'Title only', show: 'asOverflow', actionCallback: cb },
        { id: 'ov3', icon: 'pi pi-lock', ariaLabelKey: 'ARIA_KEY', show: 'asOverflow', actionCallback: cb },
        { id: 'ov4', icon: 'pi pi-lock', titleKey: 'TITLE_KEY', show: 'asOverflow', actionCallback: cb },
        { id: 'ov5', icon: 'pi pi-lock', label: 'Labeled', ariaLabel: 'Aria', show: 'asOverflow', actionCallback: cb },
      ])
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()

      const menuOverflowButton = await pageHeaderHarness.getOverflowActionMenuButton()
      expect(menuOverflowButton).toBeTruthy()
      await menuOverflowButton?.click()

      const menuItems = await pageHeaderHarness.getOverFlowMenuItems()
      expect(menuItems).toHaveLength(5)
      expect(await menuItems[0].getText()).toBe('Aria')
      expect(await menuItems[1].getText()).toBe('Title only')
      expect(await menuItems[2].getText()).toBe('Aria from key')
      expect(await menuItems[3].getText()).toBe('Title from key')
      expect(await menuItems[4].getText()).toBe('Labeled')
    })

    it('should render the figure image as decorative and the subheader as plain content', async () => {
      fixture.componentRef.setInput('figureImage', 'assets/x.png')
      fixture.componentRef.setInput('subheader', 'Sub')
      fixture.detectChanges()
      const img = fixture.nativeElement.querySelector('.figure img')
      expect(img?.getAttribute('alt')).toBe('')
      const sub = fixture.nativeElement.querySelector('#page-subheader')
      expect(sub.getAttribute('role')).toBeNull()
      expect(sub.getAttribute('aria-label')).toBeNull()
    })

    it('should give icon-only object details a text alternative', async () => {
      fixture.componentRef.setInput('objectDetails', [
        { label: 'Status', icon: 'pi pi-check', valueTooltipKey: 'STATUS_OK' },
      ])
      TestBed.inject(TranslateService).setTranslation('en', { STATUS_OK: 'Confirmed' })
      TestBed.inject(TranslateService).use('en')
      fixture.detectChanges()
      expect(fixture.nativeElement.querySelector('[name="object-detail-value"] .sr-only').textContent).toBe('Confirmed')
    })
  })

  describe('disabled action reason', () => {
    it('should make the wrapper of a disabled action with a reason keyboard-focusable', async () => {
      fixture.componentRef.setInput('actions', [
        {
          id: 'd1',
          icon: 'pi pi-lock',
          title: 'Edit',
          disabledTooltip: 'No permission',
          disabled: true,
          show: 'always',
          actionCallback: () => undefined,
        },
        { id: 'e1', icon: 'pi pi-lock', title: 'Enabled', show: 'always', actionCallback: () => undefined },
      ])
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
      const wrappers: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.toolbar > span'))
      expect(wrappers[0].getAttribute('tabindex')).toBe('0')
      expect(wrappers[0].getAttribute('aria-disabled')).toBe('true')
      expect(wrappers[0].getAttribute('aria-label')).toBe('Edit')
      expect(wrappers[1].hasAttribute('tabindex')).toBe(false)
      expect(wrappers[1].hasAttribute('aria-disabled')).toBe(false)
    })

    it('should name the wrapper of an icon-only disabled action with no title or label by the disabled reason', async () => {
      fixture.componentRef.setInput('actions', [
        {
          id: 'd2',
          icon: 'pi pi-lock',
          disabledTooltip: 'No permission',
          disabled: true,
          show: 'always',
          actionCallback: () => undefined,
        },
      ])
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
      const wrappers: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.toolbar > span'))
      expect(wrappers.length).toBeGreaterThan(0)
      // the focusable wrapper must not be an unnamed role=button (WCAG 4.1.2): fall back to the reason
      expect(wrappers[0].getAttribute('tabindex')).toBe('0')
      expect(wrappers[0].getAttribute('role')).toBe('button')
      expect(wrappers[0].getAttribute('aria-disabled')).toBe('true')
      expect(wrappers[0].getAttribute('aria-label')).toBe('No permission')
      // the button element itself must also be named (axe button-name rule)
      expect(wrappers[0].querySelector('button')?.getAttribute('aria-label')).toBe('No permission')
    })

    it('should not override the button name of a labeled disabled action with the disabled reason', async () => {
      fixture.componentRef.setInput('actions', [
        {
          id: 'd-labeled',
          label: 'Delete',
          icon: 'pi pi-trash',
          disabledTooltip: 'No permission',
          disabled: true,
          show: 'always',
          actionCallback: () => undefined,
        },
      ])
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
      const wrappers: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.toolbar > span'))
      expect(wrappers.length).toBeGreaterThan(0)
      // the wrapper announces the reason, but the button keeps its own visible label (WCAG 2.5.3):
      // a visible label always wins, so no ariaLabel override is set for the button element at all.
      expect(wrappers[0].getAttribute('role')).toBe('button')
      expect(wrappers[0].getAttribute('aria-label')).toBe('No permission')
      expect(wrappers[0].querySelector('button')?.textContent).toContain('Delete')
      expect(wrappers[0].querySelector('button')?.hasAttribute('aria-label')).toBe(false)
    })

    it('should translate the disabled-reason name for an icon-only disabled action via disabledTooltipKey', async () => {
      TestBed.inject(TranslateService).setTranslation('en', { NO_PERMISSION: 'No permission' }, true)
      fixture.componentRef.setInput('actions', [
        {
          id: 'd3',
          icon: 'pi pi-lock',
          disabledTooltipKey: 'NO_PERMISSION',
          disabled: true,
          show: 'always',
          actionCallback: () => undefined,
        },
      ])
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
      const wrappers: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.toolbar > span'))
      expect(wrappers.length).toBeGreaterThan(0)
      expect(wrappers[0].getAttribute('role')).toBe('button')
      expect(wrappers[0].getAttribute('aria-label')).toBe('No permission')
    })

    it('should only report a disabled reason for disabled actions that have a tooltip or tooltip key', () => {
      const base = { id: 'x', show: 'always' as const, actionCallback: () => undefined }
      expect(component.hasDisabledReason({ ...base, disabledTooltip: 'Nope' })).toBe(false)
      expect(component.hasDisabledReason({ ...base, disabled: true })).toBe(false)
      expect(component.hasDisabledReason({ ...base, disabled: true, disabledTooltip: 'Nope' })).toBe(true)
      expect(component.hasDisabledReason({ ...base, disabled: true, disabledTooltipKey: 'KEY' })).toBe(true)
    })

    it('should not name a wrapper without a disabled reason', () => {
      const base = { id: 'x', show: 'always' as const, actionCallback: () => undefined }
      expect(component.getInlineActionWrapperAriaLabel({ ...base, title: 'Edit' })).toBeUndefined()
      expect(component.getInlineActionWrapperAriaLabel({ ...base, title: 'Edit', disabled: true })).toBeUndefined()
    })
  })

  describe('ObjectDetailItem type (v9: required actionItemAriaLabelKey)', () => {
    it('should require actionItemAriaLabelKey for an object detail with an action button', () => {
      const withAction: ObjectDetailItem = {
        label: 'Venue',
        actionItemIcon: OpenngIcons.COPY,
        actionItemCallback: () => undefined,
        actionItemAriaLabelKey: 'COPY_VENUE',
      }
      // @ts-expect-error actionItemAriaLabelKey is required as soon as actionItemCallback is set
      const withoutName: ObjectDetailItem = {
        label: 'Venue',
        actionItemIcon: OpenngIcons.COPY,
        actionItemCallback: () => undefined,
      }
      const withoutAction: ObjectDetailItem = { label: 'Status', value: 'Confirmed' }
      // @ts-expect-error actionItemAriaLabelKey is only allowed together with actionItemCallback
      const nameWithoutAction: ObjectDetailItem = { label: 'Status', actionItemAriaLabelKey: 'UNUSED' }

      expect([withAction, withoutName, withoutAction, nameWithoutAction].map((item) => item.label)).toEqual([
        'Venue',
        'Venue',
        'Status',
        'Status',
      ])
    })

    it('should require labelKey on every DataAction', () => {
      // `DataAction.labelKey` is the breaking change this release ships, and nothing in the runtime asserts it:
      // an action without one only produces a dev-mode warning. The only thing that stops an application from
      // shipping a nameless row action is the compiler, so that is what has to be tested here — as a type test,
      // which is why the block below has no `expect`. `@ts-expect-error` is the assertion: it fails the build if
      // the property ever becomes optional again, which is the regression worth catching.
      const withLabelKey: DataAction = { id: 'a', labelKey: 'EDIT', permission: 'UPDATE' }

      // @ts-expect-error labelKey is required in v9
      const withoutLabelKey: DataAction = { id: 'b', permission: 'UPDATE' }

      expect(withLabelKey.labelKey).toBe('EDIT')
      expect(withoutLabelKey.id).toBe('b')
    })
  })

  it('should scope action ids per instance', async () => {
    const actionsWithIds: Action[] = [
      { id: 'inlineAction', label: 'Inline', show: 'always', actionCallback: () => undefined },
      { id: 'overflowAction', label: 'Overflow', show: 'asOverflow', actionCallback: () => undefined },
      { label: 'Overflow without id', show: 'asOverflow', actionCallback: () => undefined },
    ]
    const second = TestBed.createComponent(PageHeaderComponent)
    for (const f of [fixture, second]) {
      f.componentRef.setInput('actions', actionsWithIds)
      f.detectChanges()
      await f.whenStable()
      f.detectChanges()
    }

    expect(component.scopedActionId(undefined)).toBeUndefined()
    expect(fixture.nativeElement.querySelector('#inlineAction')).not.toBeNull()
    expect(second.nativeElement.querySelector('#inlineAction-1')).not.toBeNull()
    expect(second.nativeElement.querySelector('#inlineAction')).toBeNull()
    const secondOverflowItems = await firstValueFrom(second.componentInstance.overflowActions$)
    expect(secondOverflowItems.map((item) => item.id)).toEqual(['overflowAction-1', undefined])
    expect((await firstValueFrom(component.overflowActions$))[0].id).toBe('overflowAction')
    expectInstanceScopedIds([fixture.nativeElement, second.nativeElement])
  })
})

describe('PageHeaderComponent permission provider fallback', () => {
  it('should filter actions by permission via the user service when no permission checker is provided', async () => {
    const userMock = new UserServiceMock()
    userMock.permissionsTopic$.publish(['TEST#TEST_PERMISSION'])

    await TestBed.configureTestingModule({
      declarations: [PageHeaderComponent, DynamicPipe, TestRouteComponent],
      imports: [BreadcrumbModule, MenuModule, ButtonModule, TooltipModule, AngularAcceleratorModule],
      providers: [
        provideTranslateTestingService({
          en: require('./../../../../assets/i18n/en.json'),
          de: require('./../../../../assets/i18n/de.json'),
        }),
        { provide: UserService, useValue: userMock },
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        provideAppStateServiceMock(),
        provideRouter([{ path: '**', component: TestRouteComponent }]),
        provideBreadcrumbServiceMock(),
      ],
    }).compileComponents()

    const fixture = TestBed.createComponent(PageHeaderComponent)
    fixture.componentRef.setInput('actions', [
      { id: 'allowed', label: 'Allowed', show: 'always', permission: 'TEST#TEST_PERMISSION' },
      { id: 'denied', label: 'Denied', show: 'always', permission: 'OTHER#PERMISSION' },
    ])
    fixture.detectChanges()
    await fixture.whenStable()

    const harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, PageHeaderHarness)
    expect(await harness.getInlineActionButtonByLabel('Allowed')).toBeTruthy()
    expect(await harness.getInlineActionButtonByLabel('Denied')).toBeFalsy()
  })
})
