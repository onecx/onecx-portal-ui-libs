import { Component, TemplateRef } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { NoopAnimationsModule } from '@angular/platform-browser/animations'
import { provideAppStateServiceMock, provideUserServiceMock } from '@onecx/angular-integration-interface/mocks'
import {
  ensureIntersectionObserverMockExists,
  ensureOriginMockExists,
  provideTranslateTestingService,
} from '@onecx/angular-testing'
import { PrimeTemplate } from '@openng/optimus-ui/api'
import { firstValueFrom } from 'rxjs'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { ColumnType } from '../../model/column-type.model'
import { DataTableColumn } from '../../model/data-table-column.model'
import { DataListGridComponent } from './data-list-grid.component'

ensureOriginMockExists()
ensureIntersectionObserverMockExists()

jest.setTimeout(60000)

const TRANSLATIONS = { en: { OCX_DATA_TABLE: { HEADER: 'Header' } } }

/** The template name the grid projects for each column type. */
const DEFAULT_NAMES: Record<ColumnType, string> = {
  [ColumnType.STRING]: 'defaultStringListValue',
  [ColumnType.NUMBER]: 'defaultNumberListValue',
  [ColumnType.DATE]: 'defaultDateListValue',
  [ColumnType.RELATIVE_DATE]: 'defaultRelativeDateListValue',
  [ColumnType.TRANSLATION_KEY]: 'defaultTranslationKeyListValue',
}

/** The projected template name the host supplies for each column type. */
const CONTENT_NAMES: Record<ColumnType, string> = {
  [ColumnType.STRING]: 'stringListValue',
  [ColumnType.NUMBER]: 'numberListValue',
  [ColumnType.DATE]: 'dateListValue',
  [ColumnType.RELATIVE_DATE]: 'relativeDateListValue',
  [ColumnType.TRANSLATION_KEY]: 'translationKeyListValue',
}

@Component({
  standalone: false,
  changeDetection: 0,
  template: `<ocx-data-list-grid
    name="tpl-host"
    [data]="rows"
    [columns]="columns"
    [parentTemplates]="parents"
    [numberListValueTemplate]="numberOverride"
    [dateListValueTemplate]="dateOverride"
  >
    @if (projectColumnTemplates) {
      <ng-template pTemplate="numberListValue" let-rowObject="rowObject" let-column="column">
        number list value
      </ng-template>
      <ng-template pTemplate="dateListValue" let-rowObject="rowObject" let-column="column">
        date list value
      </ng-template>
      <ng-template pTemplate="amountIdListValue" let-rowObject="rowObject" let-column="column">
        amount list value
      </ng-template>
    }
  </ocx-data-list-grid>`,
})
class GridHostComponent {
  rows: Record<string, unknown>[] = [{ amount: 1, birthDate: '2020-01-02', text: 'a' }]
  columns: DataTableColumn[] = []
  parents: PrimeTemplate[] = []
  projectColumnTemplates = true
  numberOverride: TemplateRef<any> | undefined = undefined
  dateOverride: TemplateRef<any> | undefined = undefined
}

interface HostOverrides {
  parents?: PrimeTemplate[]
  projectColumnTemplates?: boolean
  number?: TemplateRef<any>
  date?: TemplateRef<any>
}

async function createFixture(overrides: HostOverrides = {}) {
  await TestBed.configureTestingModule({
    declarations: [GridHostComponent, DataListGridComponent],
    imports: [AngularAcceleratorOptimusModule, AngularAcceleratorModule, NoopAnimationsModule],
    providers: [provideTranslateTestingService(TRANSLATIONS), provideUserServiceMock(), provideAppStateServiceMock()],
  }).compileComponents()

  const fixture: ComponentFixture<GridHostComponent> = TestBed.createComponent(GridHostComponent)
  fixture.componentInstance.parents = overrides.parents ?? []
  fixture.componentInstance.projectColumnTemplates = overrides.projectColumnTemplates ?? true
  fixture.componentInstance.numberOverride = overrides.number
  fixture.componentInstance.dateOverride = overrides.date
  fixture.detectChanges()
  return fixture
}

function gridOf(fixture: ComponentFixture<GridHostComponent>): DataListGridComponent {
  return fixture.debugElement.children[0].componentInstance as DataListGridComponent
}

function marker(tag: string): TemplateRef<any> {
  return { templateTag: tag } as unknown as TemplateRef<any>
}

function named(name: string, template: TemplateRef<any>): PrimeTemplate {
  const primeTemplate = new PrimeTemplate(template)
  primeTemplate.name = name
  return primeTemplate
}

/** The grid resolves its column templates from an effect reacting to the column list. */
async function setColumns(grid: DataListGridComponent, columns: DataTableColumn[]): Promise<void> {
  grid.stateService.columns.set(columns)
  await new Promise((resolve) => setTimeout(resolve, 100))
}

async function resolve(
  grid: DataListGridComponent,
  columnType: ColumnType,
  id: string
): Promise<TemplateRef<any> | null> {
  const column: DataTableColumn = { id, nameKey: 'OCX_DATA_TABLE.HEADER', columnType }
  return firstValueFrom(grid.getTemplate(column))
}

describe('DataListGridComponent list value template resolution', () => {
  it.each(Object.values(ColumnType))(
    'given a column of type %s, when no template of its own or of its type is supplied, then the projected default template for that type is used',
    async (columnType) => {
      const fixture = await createFixture({ projectColumnTemplates: false })
      const grid = gridOf(fixture)
      await setColumns(grid, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType }])
      const projected = grid.viewTemplates().find((template) => template.name === DEFAULT_NAMES[columnType])

      await expect(resolve(grid, columnType, 'other')).resolves.toBe(projected?.template)
    }
  )

  it('given a projected template for the column type, when a column of that type is resolved, then the projected template wins over the projected default', async () => {
    const fixture = await createFixture()
    const grid = gridOf(fixture)
    await setColumns(grid, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }])
    const projected = grid.templates().find((template) => template.name === CONTENT_NAMES[ColumnType.NUMBER])

    await expect(resolve(grid, ColumnType.NUMBER, 'other')).resolves.toBe(projected?.template)
  })

  it('given a number list value input override and a projected template, when a number column is resolved, then the input wins', async () => {
    const override = marker('number-override')
    const fixture = await createFixture({ number: override })
    const grid = gridOf(fixture)
    await setColumns(grid, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }])

    await expect(resolve(grid, ColumnType.NUMBER, 'other')).resolves.toBe(override)
  })

  it('given a date list value input override and a projected template, when a date column is resolved, then the input wins', async () => {
    const override = marker('date-override')
    const fixture = await createFixture({ date: override })
    const grid = gridOf(fixture)
    await setColumns(grid, [{ id: 'birthDate', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.DATE }])

    await expect(resolve(grid, ColumnType.DATE, 'birthDate')).resolves.toBe(override)
  })
})

describe('DataListGridComponent templates forwarded by the parent', () => {
  it.each(Object.values(ColumnType))(
    'given a %s template forwarded by the parent, when a column of that type is resolved, then the forwarded template is used',
    async (columnType) => {
      const forwarded = marker(`parent-${columnType}`)
      const fixture = await createFixture({
        parents: [named(CONTENT_NAMES[columnType], forwarded)],
        projectColumnTemplates: false,
      })
      const grid = gridOf(fixture)
      await setColumns(grid, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType }])

      await expect(resolve(grid, columnType, 'other')).resolves.toBe(forwarded)
    }
  )

  it('given a projected template and a template forwarded by the parent for the same name, when a column of that type is resolved, then the projected template wins', async () => {
    const forwarded = marker('parent-number')
    const fixture = await createFixture({ parents: [named(CONTENT_NAMES[ColumnType.NUMBER], forwarded)] })
    const grid = gridOf(fixture)
    await setColumns(grid, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }])
    const projected = grid.templates().find((template) => template.name === CONTENT_NAMES[ColumnType.NUMBER])

    await expect(resolve(grid, ColumnType.NUMBER, 'other')).resolves.toBe(projected?.template)
  })
})

describe('DataListGridComponent column id precedence and caching', () => {
  it('given a template named after the column id, when the column is resolved, then the column id template wins over the column type template', async () => {
    const fixture = await createFixture()
    const grid = gridOf(fixture)
    await setColumns(grid, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }])
    const projected = grid.templates().find((template) => template.name === 'amountIdListValue')

    await expect(resolve(grid, ColumnType.NUMBER, 'amount')).resolves.toBe(projected?.template)
  })

  it('given a column without a template named after its column id, when the column is resolved, then the column type template is used', async () => {
    const fixture = await createFixture({ projectColumnTemplates: false })
    const grid = gridOf(fixture)
    await setColumns(grid, [{ id: 'birthDate', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.DATE }])
    const projected = grid.viewTemplates().find((template) => template.name === 'defaultDateListValue')

    await expect(resolve(grid, ColumnType.DATE, 'birthDate')).resolves.toBe(projected?.template)
  })

  it('given a column, when the template is resolved twice, then the identical observable is returned', async () => {
    const fixture = await createFixture()
    const grid = gridOf(fixture)
    await setColumns(grid, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }])
    const column: DataTableColumn = { id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }

    const first = grid.getTemplate(column)

    expect(grid.getTemplate(column)).toBe(first)
    await expect(firstValueFrom(first)).resolves.not.toBeNull()
  })
})
