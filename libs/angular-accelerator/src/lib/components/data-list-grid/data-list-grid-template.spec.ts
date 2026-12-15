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
import { firstValueFrom, of } from 'rxjs'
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
    [stringListValueTemplate]="stringOverride"
    [numberListValueTemplate]="numberOverride"
    [dateListValueTemplate]="dateOverride"
    [relativeDateListValueTemplate]="relativeDateOverride"
    [translationKeyListValueTemplate]="translationKeyOverride"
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
  stringOverride: TemplateRef<any> | undefined = undefined
  numberOverride: TemplateRef<any> | undefined = undefined
  dateOverride: TemplateRef<any> | undefined = undefined
  relativeDateOverride: TemplateRef<any> | undefined = undefined
  translationKeyOverride: TemplateRef<any> | undefined = undefined
}

interface HostOverrides {
  parents?: PrimeTemplate[]
  projectColumnTemplates?: boolean
  string?: TemplateRef<any>
  number?: TemplateRef<any>
  date?: TemplateRef<any>
  relativeDate?: TemplateRef<any>
  translationKey?: TemplateRef<any>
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
  fixture.componentInstance.stringOverride = overrides.string
  fixture.componentInstance.numberOverride = overrides.number
  fixture.componentInstance.dateOverride = overrides.date
  fixture.componentInstance.relativeDateOverride = overrides.relativeDate
  fixture.componentInstance.translationKeyOverride = overrides.translationKey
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

/**
 * Compares template references by identity. Jest's own matchers pretty-print a TemplateRef on failure,
 * which can exhaust the worker heap, so the comparison is done here and only a boolean is asserted.
 * An undefined expected value is rejected explicitly so that a missing lookup cannot pass as a match.
 * A null expected value is allowed and means that no template is expected.
 */
async function expectSameTemplate(
  actual: Promise<TemplateRef<any> | null>,
  expected: TemplateRef<any> | null | undefined
): Promise<void> {
  expect(expected === undefined).toBe(false)
  expect((await actual) === expected).toBe(true)
}

describe('DataListGridComponent list value template resolution', () => {
  it.each(Object.values(ColumnType))(
    'given a column of type %s, when no template of its own or of its type is supplied, then the projected default template for that type is used',
    async (columnType) => {
      const fixture = await createFixture({ projectColumnTemplates: false })
      const grid = gridOf(fixture)
      await setColumns(grid, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType }])
      const projected = grid.viewTemplates().find((template) => template.name === DEFAULT_NAMES[columnType])

      await expectSameTemplate(resolve(grid, columnType, 'other'), projected?.template)
    }
  )

  it('given a projected template for the column type, when a column of that type is resolved, then the projected template wins over the projected default', async () => {
    const fixture = await createFixture()
    const grid = gridOf(fixture)
    await setColumns(grid, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }])
    const projected = grid.templates().find((template) => template.name === CONTENT_NAMES[ColumnType.NUMBER])

    await expectSameTemplate(resolve(grid, ColumnType.NUMBER, 'other'), projected?.template)
  })

  it('given a string list value input override and a projected template, when a string column is resolved, then the input wins', async () => {
    const override = marker('string-override')
    const fixture = await createFixture({ string: override })
    const grid = gridOf(fixture)
    await setColumns(grid, [{ id: 'text', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.STRING }])

    await expectSameTemplate(resolve(grid, ColumnType.STRING, 'text'), override)
  })

  it('given a number list value input override and a projected template, when a number column is resolved, then the input wins', async () => {
    const override = marker('number-override')
    const fixture = await createFixture({ number: override })
    const grid = gridOf(fixture)
    await setColumns(grid, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }])

    await expectSameTemplate(resolve(grid, ColumnType.NUMBER, 'other'), override)
  })

  it('given a date list value input override and a projected template, when a date column is resolved, then the input wins', async () => {
    const override = marker('date-override')
    const fixture = await createFixture({ date: override })
    const grid = gridOf(fixture)
    await setColumns(grid, [{ id: 'birthDate', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.DATE }])

    await expectSameTemplate(resolve(grid, ColumnType.DATE, 'birthDate'), override)
  })

  it('given a relative date list value input override and a projected template, when a relative date column is resolved, then the input wins', async () => {
    const override = marker('relative-date-override')
    const fixture = await createFixture({ relativeDate: override })
    const grid = gridOf(fixture)
    await setColumns(grid, [
      { id: 'updatedAt', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.RELATIVE_DATE },
    ])

    await expectSameTemplate(resolve(grid, ColumnType.RELATIVE_DATE, 'updatedAt'), override)
  })

  it('given a translation key list value input override and a projected template, when a translation key column is resolved, then the input wins', async () => {
    const override = marker('translation-key-override')
    const fixture = await createFixture({ translationKey: override })
    const grid = gridOf(fixture)
    await setColumns(grid, [{ id: 'status', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.TRANSLATION_KEY }])

    await expectSameTemplate(resolve(grid, ColumnType.TRANSLATION_KEY, 'status'), override)
  })

  it.each([ColumnType.STRING, ColumnType.RELATIVE_DATE, ColumnType.TRANSLATION_KEY])(
    'given a %s input override and a named template of that type, when a column of that type is resolved, then the input override wins',
    async (columnType) => {
      const override = marker(`override-${columnType}`)
      const overrides: Record<string, HostOverrides> = {
        [ColumnType.STRING]: { string: override },
        [ColumnType.RELATIVE_DATE]: { relativeDate: override },
        [ColumnType.TRANSLATION_KEY]: { translationKey: override },
      }
      const fixture = await createFixture({
        ...overrides[columnType],
        parents: [named(CONTENT_NAMES[columnType], marker(`forwarded-${columnType}`))],
      })
      const grid = gridOf(fixture)
      await setColumns(grid, [{ id: 'other', nameKey: 'OCX_DATA_TABLE.HEADER', columnType }])

      await expectSameTemplate(resolve(grid, columnType, 'other'), override)
    }
  )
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

      await expectSameTemplate(resolve(grid, columnType, 'other'), forwarded)
    }
  )

  it('given a projected template and a template forwarded by the parent for the same name, when a column of that type is resolved, then the projected template wins', async () => {
    const forwarded = marker('parent-number')
    const fixture = await createFixture({ parents: [named(CONTENT_NAMES[ColumnType.NUMBER], forwarded)] })
    const grid = gridOf(fixture)
    await setColumns(grid, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }])
    const projected = grid.templates().find((template) => template.name === CONTENT_NAMES[ColumnType.NUMBER])

    await expectSameTemplate(resolve(grid, ColumnType.NUMBER, 'other'), projected?.template)
  })
})

describe('DataListGridComponent column id precedence and caching', () => {
  it('given a template named after the column id, when the column is resolved, then the column id template wins over the column type template', async () => {
    const fixture = await createFixture()
    const grid = gridOf(fixture)
    await setColumns(grid, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }])
    const projected = grid.templates().find((template) => template.name === 'amountIdListValue')

    await expectSameTemplate(resolve(grid, ColumnType.NUMBER, 'amount'), projected?.template)
  })

  it('given a template named after the column id and a number input override, when the column is resolved, then the column id template wins over the input override', async () => {
    const fixture = await createFixture({ number: marker('number-override') })
    const grid = gridOf(fixture)
    await setColumns(grid, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }])
    const projected = grid.templates().find((template) => template.name === 'amountIdListValue')

    await expectSameTemplate(resolve(grid, ColumnType.NUMBER, 'amount'), projected?.template)
  })

  it('given a column without a template named after its column id, when the column is resolved, then the column type template is used', async () => {
    const fixture = await createFixture({ projectColumnTemplates: false })
    const grid = gridOf(fixture)
    await setColumns(grid, [{ id: 'birthDate', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.DATE }])
    const projected = grid.viewTemplates().find((template) => template.name === 'defaultDateListValue')

    await expectSameTemplate(resolve(grid, ColumnType.DATE, 'birthDate'), projected?.template)
  })

  it('given a column, when the template is resolved twice, then the identical observable is returned', async () => {
    const fixture = await createFixture()
    const grid = gridOf(fixture)
    await setColumns(grid, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }])
    const column: DataTableColumn = { id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }

    const first = grid.getTemplate(column)

    expect(grid.getTemplate(column) === first).toBe(true)
    expect((await firstValueFrom(first)) !== null).toBe(true)
  })
})

describe('DataListGridComponent unknown column types', () => {
  it.each(['UNKNOWN', 'toString', 'constructor', '__proto__'])(
    'given a column of the unknown type %s, when it is resolved, then the string column template is used',
    async (unknownType) => {
      const fixture = await createFixture({ projectColumnTemplates: false })
      const grid = gridOf(fixture)
      await setColumns(grid, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.STRING }])
      const projected = grid.viewTemplates().find((template) => template.name === DEFAULT_NAMES[ColumnType.STRING])

      await expectSameTemplate(resolve(grid, unknownType as ColumnType, 'other'), projected?.template)
    }
  )
})

describe('DataListGridComponent without any list value template', () => {
  it.each(Object.values(ColumnType))(
    'given no template at all, when a column of type %s is resolved, then null is returned',
    async (columnType) => {
      const fixture = await createFixture()
      const grid = gridOf(fixture)
      ;(grid as any).templatesObservables = {}
      ;(grid as any).templates$ = of([])
      ;(grid as any).viewTemplates$ = of([])
      ;(grid as any).parentTemplates$ = of([])

      const column: DataTableColumn = { id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType }

      await expectSameTemplate(firstValueFrom(grid.getTemplate(column)), null)
    }
  )
})
