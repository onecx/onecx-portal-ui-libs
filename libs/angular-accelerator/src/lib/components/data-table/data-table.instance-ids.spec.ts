import { Component, TemplateRef, ViewChild } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'
import { BrowserAnimationsModule } from '@angular/platform-browser/animations'
import { expectNoAxeViolations, provideTranslateTestingService } from '@onecx/angular-testing'
import { provideUserServiceMock, UserServiceMock } from '@onecx/angular-integration-interface/mocks'
import { HAS_PERMISSION_CHECKER } from '@onecx/angular-utils'
import { UserService } from '@onecx/angular-integration-interface'
import { PrimeTemplate } from '@openng/optimus-ui/api'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { ColumnType } from '../../model/column-type.model'
import type { DataTableColumn } from '../../model/data-table-column.model'
import { DataViewStateService } from '../../services/data-view-state.service'
import { DataTableComponent } from './data-table.component'
import { expectInstanceScopedIds, INSTANCE_ID_AXE_RULES } from '../../../../testing'

// Split out of data-table.component.spec.ts to keep that legacy file from growing.
vi.setConfig({ testTimeout: 60000, hookTimeout: 60000 })

@Component({ standalone: false, template: '' })
class TestRouteComponent {}

@Component({ template: '<ng-template #tpl><span>details</span></ng-template>', standalone: true })
class TemplateHostComponent {
  @ViewChild('tpl', { static: true }) tpl!: TemplateRef<unknown>
}

const columns: DataTableColumn[] = [
  { columnType: ColumnType.STRING, id: 'name', nameKey: 'COLUMN_HEADER_NAME.NAME', sortable: true },
]

const row = { id: 'row-1', name: 'some name' }

/** Every id of the table that both instances share apart from their suffix. */
const sharedIds = [`${row.id}-viewButton`, `${columns[0].id}-header-name`, `ocx-data-row-${row.id}`]

/** A table with the view action, the expansion column and a rendered first row. */
async function createTable(): Promise<ComponentFixture<DataTableComponent>> {
  const fixture = TestBed.createComponent(DataTableComponent)
  // the action column only renders once the viewTableRow action is observed
  fixture.componentInstance.viewTableRow.subscribe(() => undefined)
  const host = TestBed.createComponent(TemplateHostComponent)
  const expansionTemplate = new PrimeTemplate(host.componentInstance.tpl)
  expansionTemplate.name = 'expansion'
  fixture.componentInstance.parentTemplates.set([expansionTemplate])
  fixture.componentInstance.rows.set([row as any])
  fixture.componentInstance.columns = columns as any
  fixture.componentRef.setInput('viewPermission', 'VIEW')
  fixture.componentRef.setInput('expandable', true)
  fixture.detectChanges()
  return fixture
}

/** The first expansion toggle of the table; expanding a row needs a viewTableRow subscriber. */
const expansionToggle = (fixture: ComponentFixture<DataTableComponent>): HTMLButtonElement =>
  fixture.nativeElement.querySelector('td[name="expansion-column"] button') as HTMLButtonElement

/** The resolved id of every shared id, or null when the table does not render it. */
const idsIn = (fixture: ComponentFixture<DataTableComponent>, suffix: string): (string | null)[] =>
  sharedIds.map((id) => fixture.nativeElement.querySelector(`[id="${id}${suffix}"]`)?.id ?? null)

describe('DataTableComponent instance scoped ids', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DataTableComponent, TestRouteComponent],
      imports: [AngularAcceleratorOptimusModule, BrowserAnimationsModule, AngularAcceleratorModule],
      providers: [
        provideTranslateTestingService({
          en: require('../../../../assets/i18n/en.json'),
          de: require('../../../../assets/i18n/de.json'),
        }),
        provideUserServiceMock(),
        provideRouter([{ path: '**', component: TestRouteComponent }]),
        { provide: HAS_PERMISSION_CHECKER, useExisting: UserService },
        DataViewStateService,
      ],
    }).compileComponents()
    TestBed.inject(UserServiceMock).permissionsTopic$.publish(['VIEW', 'EDIT', 'DELETE'])
  })

  it('given two tables, when rendered, then every shared id keeps its own suffix', async () => {
    const first = await createTable()
    const second = await createTable()
    expect(idsIn(first, '')).toEqual(sharedIds)
    expect(idsIn(second, '-1')).toEqual(sharedIds.map((id) => `${id}-1`))
    expectInstanceScopedIds([first.nativeElement, second.nativeElement])
    await expectNoAxeViolations(document.body, { rules: [...INSTANCE_ID_AXE_RULES] })
  })

  it('given two tables, when a row is expanded, then each toggle names the row of its own table', async () => {
    const first = await createTable()
    const second = await createTable()
    // both tables share the DataViewStateService provided by the test module, so one toggle expands both rows
    expansionToggle(first).click()
    first.detectChanges()
    second.detectChanges()
    // each table names the row it controls with its own suffix instead of the shared, unsuffixed id
    expect(expansionToggle(first).getAttribute('aria-controls')).toBe(`ocx-expanded-row-${row.id}`)
    expect(expansionToggle(second).getAttribute('aria-controls')).toBe(`ocx-expanded-row-${row.id}-1`)
    // and the row each toggle names is rendered, so the reference resolves inside its own table
    expect(first.nativeElement.querySelector(`[id="ocx-expanded-row-${row.id}"]`)).not.toBeNull()
    expect(second.nativeElement.querySelector(`[id="ocx-expanded-row-${row.id}-1"]`)).not.toBeNull()
  })
})
