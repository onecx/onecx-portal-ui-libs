import { ComponentFixture, TestBed } from '@angular/core/testing'
import { NoopAnimationsModule } from '@angular/platform-browser/animations'
import { ActivatedRoute, RouterModule } from '@angular/router'
import { Component } from '@angular/core'
import { TranslateService } from '@ngx-translate/core'
import { UserService } from '@onecx/angular-integration-interface'
import {
  provideAppStateServiceMock,
  provideUserServiceMock,
  UserServiceMock,
} from '@onecx/angular-integration-interface/mocks'
import {
  ensureIntersectionObserverMockExists,
  ensureOriginMockExists,
  provideTranslateTestingService,
} from '@onecx/angular-testing'
import { HAS_PERMISSION_CHECKER } from '@onecx/angular-utils'
import { TooltipStyle } from '@openng/optimus-ui/tooltip'
import { DataViewStateService } from '../../services/data-view-state.service'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { DataListGridComponent } from './data-list-grid.component'
import type { ViewLayout } from '../../model/view-layout.model'
import { expectMenuPopupClosed, expectMenuPopupOpen } from '../data-table/overflow-menu-semantics.assertions'

ensureOriginMockExists()
ensureIntersectionObserverMockExists()

globalThis.MutationObserver = jest.fn(function MutationObserver() {
  this.observe = jest.fn()
  this.disconnect = jest.fn()
  return this
})

const TRANSLATIONS = {
  'OCX_DATA_LIST_GRID.MORE_ACTIONS_ARIA_LABEL': 'More actions',
  'OCX_DATA_LIST_GRID.MORE_ACTIONS_TOOLTIP': 'More actions',
  'OCX_DATA_LIST_GRID.EMPTY_RESULT': 'No results',
}
const DATA = [
  { id: '1', name: 'first', description: 'd1', status: 's1' },
  { id: '2', name: 'second', description: 'd2', status: 's2' },
]
const COLUMNS = [
  { columnType: 'STRING' as never, id: 'name', nameKey: 'name' },
  { columnType: 'STRING' as never, id: 'description', nameKey: 'description' },
]
const OVERFLOW_ACTION = {
  permission: 'OVERFLOW#ACTION',
  callback: () => undefined,
  id: 'overflowAction',
  labelKey: 'OVERFLOW_ACTION_KEY',
  showAsOverflow: true,
}

@Component({ standalone: false, template: '' })
class TestRouteComponent {}

async function setupGrid() {
  await TestBed.configureTestingModule({
    declarations: [DataListGridComponent, TestRouteComponent],
    imports: [
      AngularAcceleratorOptimusModule,
      AngularAcceleratorModule,
      RouterModule.forRoot([{ path: '**', component: TestRouteComponent }]),
      NoopAnimationsModule,
    ],
    providers: [
      provideTranslateTestingService(TRANSLATIONS),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => '1' } } } },
      provideUserServiceMock(),
      provideAppStateServiceMock(),
      TooltipStyle,
      { provide: HAS_PERMISSION_CHECKER, useExisting: UserService },
      DataViewStateService,
    ],
  }).compileComponents()

  const fixture: ComponentFixture<DataListGridComponent> = TestBed.createComponent(DataListGridComponent)
  fixture.componentRef.setInput('data', DATA)
  fixture.componentRef.setInput('columns', COLUMNS)
  TestBed.inject(TranslateService).use('en')
  TestBed.inject(UserServiceMock).permissionsTopic$.publish(['OVERFLOW#ACTION'])
  const stateService = TestBed.inject(DataViewStateService)
  fixture.componentRef.setInput('additionalActions', [OVERFLOW_ACTION])
  fixture.detectChanges()
  await fixture.whenStable()
  fixture.detectChanges()
  return { fixture, stateService }
}

// Review of #1903: the ARIA attributes on the overflow triggers only mean something when they track
// the popup they really open. These specs drive the real `@openng/optimus-ui` `Menu` (never a stub)
// and resolve `aria-controls` against the live document.
const LIST_TRIGGER = 'data-list-overflow-item-menu-button'
const GRID_TRIGGER = 'data-grid-item-menu-button'

function triggersOf(fixture: ComponentFixture<DataListGridComponent>, name: string): HTMLButtonElement[] {
  return Array.from(fixture.nativeElement.querySelectorAll(`[name="${name}"]`))
}

function clickAndRedraw(fixture: ComponentFixture<DataListGridComponent>, host: HTMLButtonElement) {
  host.click()
  fixture.detectChanges()
}

// Review of #1903: the ARIA attributes on the overflow triggers only mean something when they track
// the popup they really open. These specs drive the real `@openng/optimus-ui` `Menu` (never a stub)
// and resolve `aria-controls` against the live document.
describe('data list grid overflow menu trigger semantics', () => {
  let fixture: ComponentFixture<DataListGridComponent>
  let stateService: DataViewStateService

  beforeEach(async () => {
    const setup = await setupGrid()
    fixture = setup.fixture
    stateService = setup.stateService
  })

  const render = async (layout: ViewLayout) => {
    stateService.layout.set(layout)
    fixture.detectChanges()
    await fixture.whenStable()
    fixture.detectChanges()
  }

  const listTriggers = () => triggersOf(fixture, LIST_TRIGGER)
  const grid = () => triggersOf(fixture, GRID_TRIGGER)

  it('starts collapsed on the list trigger', async () => {
    await render('list')
    expect(listTriggers().length).toBeGreaterThan(0)
    for (const host of listTriggers()) expectMenuPopupClosed(host)
  })

  it('expands the list trigger and points aria-controls at the real popup', async () => {
    await render('list')
    clickAndRedraw(fixture, listTriggers()[0])
    expect(listTriggers()[0].getAttribute('aria-expanded')).toBe('true')
    expectMenuPopupOpen(listTriggers()[0])
    expect(listTriggers()[1].getAttribute('aria-expanded')).toBe('false')
  })

  it('collapses the list trigger again and drops the controls reference', async () => {
    await render('list')
    const button = listTriggers()[0]
    clickAndRedraw(fixture, button)
    clickAndRedraw(fixture, button)
    expectMenuPopupClosed(button)
  })

  it('keeps the grid trigger in sync with the grid menu', async () => {
    await render('grid')
    expect(grid().length).toBeGreaterThan(0)
    expectMenuPopupClosed(grid()[0])

    clickAndRedraw(fixture, grid()[0])
    expect(grid()[0].getAttribute('aria-expanded')).toBe('true')
    expectMenuPopupOpen(grid()[0])

    clickAndRedraw(fixture, grid()[0])
    expectMenuPopupClosed(grid()[0])
  })
})
