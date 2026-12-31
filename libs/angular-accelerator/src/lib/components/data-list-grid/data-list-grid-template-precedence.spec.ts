import { firstValueFrom } from 'rxjs'
import { ColumnType } from '../../model/column-type.model'
import { DataTableColumn } from '../../model/data-table-column.model'
import {
  DEFAULT_NAMES,
  createFixture,
  expectSameTemplate,
  gridOf,
  marker,
  resolve,
  setColumns,
} from './data-list-grid-template.spec-setup'

// Every test builds the full grid inside a host component. Under parallel-worker CPU contention the
// render can exceed Vitest's 5s default, so the ceiling is raised to keep the assertions deterministic.
vi.setConfig({ testTimeout: 60000, hookTimeout: 60000 })

describe('DataListGridComponent column id precedence and caching', () => {
  it('given a template named after the column id, when the column is resolved, then the column id template wins over the column type template', async () => {
    const fixture = await createFixture()
    const grid = gridOf(fixture)
    await setColumns(fixture, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }])
    const projected = grid.templates().find((template) => template.name === 'amountIdListValue')

    await expectSameTemplate(resolve(grid, ColumnType.NUMBER, 'amount'), projected?.template)
  })

  it('given a template named after the column id and a number input override, when the column is resolved, then the column id template wins over the input override', async () => {
    const fixture = await createFixture({ number: marker('number-override') })
    const grid = gridOf(fixture)
    await setColumns(fixture, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }])
    const projected = grid.templates().find((template) => template.name === 'amountIdListValue')

    await expectSameTemplate(resolve(grid, ColumnType.NUMBER, 'amount'), projected?.template)
  })

  it('given a column without a template named after its column id, when the column is resolved, then the column type template is used', async () => {
    const fixture = await createFixture({ projectColumnTemplates: false })
    const grid = gridOf(fixture)
    await setColumns(fixture, [{ id: 'birthDate', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.DATE }])
    const projected = grid.viewTemplates().find((template) => template.name === 'defaultDateListValue')

    await expectSameTemplate(resolve(grid, ColumnType.DATE, 'birthDate'), projected?.template)
  })

  it('given a column, when the template is resolved twice, then the identical observable is returned', async () => {
    const fixture = await createFixture()
    const grid = gridOf(fixture)
    await setColumns(fixture, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }])
    const column: DataTableColumn = { id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }

    const first = grid.getTemplate(column)

    expect(grid.getTemplate(column)).toBe(first)
    expect(await firstValueFrom(first)).not.toBeNull()
  })
})

describe('DataListGridComponent unknown column types', () => {
  it.each(['UNKNOWN', 'toString', 'constructor', '__proto__'])(
    'given a column of the unknown type %s, when it is resolved, then the string column template is used',
    async (unknownType) => {
      const fixture = await createFixture({ projectColumnTemplates: false })
      const grid = gridOf(fixture)
      await setColumns(fixture, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.STRING }])
      const projected = grid.viewTemplates().find((template) => template.name === DEFAULT_NAMES[ColumnType.STRING])

      await expectSameTemplate(resolve(grid, unknownType as ColumnType, 'other'), projected?.template)
    }
  )
})
