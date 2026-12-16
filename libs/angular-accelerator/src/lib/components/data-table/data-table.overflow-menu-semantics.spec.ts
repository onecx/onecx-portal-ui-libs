import { ComponentFixture, TestBed } from '@angular/core/testing'
import { Component } from '@angular/core'
import { BrowserAnimationsModule } from '@angular/platform-browser/animations'
import { provideUserServiceMock, UserServiceMock } from '@onecx/angular-integration-interface/mocks'
import { DataTableHarness, provideTranslateTestingService } from '../../../../testing'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { HAS_PERMISSION_CHECKER } from '@onecx/angular-utils'
import { UserService } from '@onecx/angular-integration-interface'
import { DataViewStateService } from '../../services/data-view-state.service'
import { ColumnType } from '../../model/column-type.model'
import { DataTableComponent } from './data-table.component'
import { provideRouter, Router } from '@angular/router'
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { expectMenuPopupClosed, expectMenuPopupOpen } from './overflow-menu-semantics.assertions'

jest.setTimeout(60000)

const TRANSLATIONS = {
  en: {
    OCX_DATA_TABLE: { MORE_ACTIONS: 'More actions' },
    COLUMN_HEADER_NAME: { NAME: 'Name' },
  },
}
const ROWS = [
  { id: '1', name: 'first' },
  { id: '2', name: 'second' },
]
const COLUMNS = [{ columnType: ColumnType.STRING, id: 'name', nameKey: 'COLUMN_HEADER_NAME.NAME' }]
const OVERFLOW_ACTION = {
  permission: 'OVERFLOW#VIEW',
  callback: () => undefined,
  id: 'actionId',
  labelKey: 'Label',
  showAsOverflow: true,
}
const TRIGGER = '[name="data-table-overflow-action-button"]'

@Component({ standalone: false, template: '' })
class TestRouteComponent {}

async function setupTable() {
  await TestBed.configureTestingModule({
    declarations: [DataTableComponent, TestRouteComponent],
    imports: [AngularAcceleratorOptimusModule, BrowserAnimationsModule, AngularAcceleratorModule],
    providers: [
      provideTranslateTestingService(TRANSLATIONS),
      provideUserServiceMock(),
      provideRouter([{ path: '**', component: TestRouteComponent }]),
      { provide: HAS_PERMISSION_CHECKER, useExisting: UserService },
      DataViewStateService,
    ],
  }).compileComponents()

  const fixture: ComponentFixture<DataTableComponent> = TestBed.createComponent(DataTableComponent)
  fixture.componentInstance.rows.set(ROWS as any)
  fixture.componentInstance.columns = COLUMNS as any
  TestBed.inject(UserServiceMock).permissionsTopic$.publish(['OVERFLOW#VIEW'])
  fixture.componentInstance.additionalActions = [OVERFLOW_ACTION as any]
  fixture.detectChanges()
  await Promise.resolve()
  fixture.detectChanges()
  const harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataTableHarness)
  TestBed.inject(Router)
  return { fixture, harness }
}

const trigger = (fixture: ComponentFixture<DataTableComponent>) =>
  fixture.nativeElement.querySelector(TRIGGER) as HTMLButtonElement
const triggers = (fixture: ComponentFixture<DataTableComponent>): HTMLButtonElement[] =>
  Array.from(fixture.nativeElement.querySelectorAll(TRIGGER))

function expectExactlyOneExpanded(buttons: HTMLButtonElement[]) {
  const expanded = buttons.filter((b) => b.getAttribute('aria-expanded') === 'true')
  expect(expanded.length).toBe(1)
  const controlsId = expanded[0]?.getAttribute('aria-controls')
  expect(controlsId).toBeTruthy()
  expect(document.getElementById(controlsId!)?.id).toBe(controlsId)
}

// The review of #1903 asked to confirm against the real popup that the ARIA state on the overflow
// trigger follows the `p-menu` it opens: `Menu.visible` is a plain (non-signal) property written by
// `show()`/`hide()`, and `Menu.id` is applied to the popup overlay element itself. These specs drive
// the real `@openng/optimus-ui` `Menu` — never a stub.
describe('data-table overflow menu trigger semantics', () => {
  let fixture: ComponentFixture<DataTableComponent>
  let dataTable: DataTableHarness

  beforeEach(async () => {
    const setup = await setupTable()
    fixture = setup.fixture
    dataTable = setup.harness
  })

  const open = async () => {
    await (await dataTable.getOverflowActionMenuButton())?.click()
    fixture.detectChanges()
  }

  it('describes itself as a menu popup and starts collapsed', async () => {
    expect(await dataTable.getOverflowActionMenuButton()).toBeTruthy()
    expectMenuPopupClosed(trigger(fixture))
  })

  it('follows the opened menu through aria-expanded and aria-controls', async () => {
    await open()
    expect(trigger(fixture).getAttribute('aria-expanded')).toBe('true')
    expectMenuPopupOpen(trigger(fixture))
  })

  it('collapses again when the menu is closed and drops the controls reference', async () => {
    await open()
    expect(await (await dataTable.getOverflowMenu())!.isOpen()).toBe(true)
    trigger(fixture).click()
    fixture.detectChanges()
    expectMenuPopupClosed(trigger(fixture))
  })

  it('keeps exactly one row trigger expanded while another opens', () => {
    const buttons = triggers(fixture)
    expect(buttons.length).toBe(2)
    buttons[0].click()
    fixture.detectChanges()
    expect(triggers(fixture)[0].getAttribute('aria-expanded')).toBe('true')
    expect(triggers(fixture)[1].getAttribute('aria-expanded')).toBe('false')
    expect(triggers(fixture)[1].getAttribute('aria-controls')).toBeNull()

    buttons[1].click()
    fixture.detectChanges()
    expectExactlyOneExpanded(triggers(fixture))
  })

  it('exposes the semantics on every row trigger button', () => {
    for (const host of triggers(fixture)) {
      expect(host.getAttribute('aria-haspopup')).toBe('menu')
      expect(host.tagName).toBe('BUTTON')
    }
  })
})
