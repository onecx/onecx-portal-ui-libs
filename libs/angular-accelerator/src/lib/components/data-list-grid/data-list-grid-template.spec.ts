import { ColumnType } from '../../model/column-type.model'
import {
  CONTENT_NAMES,
  DEFAULT_NAMES,
  createFixture,
  expectSameTemplate,
  gridOf,
  marker,
  named,
  overrideFor,
  resolve,
  setColumns,
} from './data-list-grid-template.spec-setup'

// Every test builds the full grid inside a host component. Under parallel-worker CPU contention the
// render can exceed Vitest's 5s default, so the ceiling is raised to keep the assertions deterministic.
vi.setConfig({ testTimeout: 60000, hookTimeout: 60000 })

describe('DataListGridComponent default and projected list value templates', () => {
  it.each(Object.values(ColumnType))(
    'given a column of type %s, when no template of its own or of its type is supplied, then the projected default template for that type is used',
    async (columnType) => {
      const fixture = await createFixture({ projectColumnTemplates: false })
      const grid = gridOf(fixture)
      await setColumns(fixture, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType }])
      const projected = grid.viewTemplates().find((template) => template.name === DEFAULT_NAMES[columnType])

      await expectSameTemplate(resolve(grid, columnType, 'other'), projected?.template)
    }
  )

  it('given a projected template for the column type, when a column of that type is resolved, then the projected template wins over the projected default', async () => {
    const fixture = await createFixture()
    const grid = gridOf(fixture)
    await setColumns(fixture, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }])
    const projected = grid.templates().find((template) => template.name === CONTENT_NAMES[ColumnType.NUMBER])

    await expectSameTemplate(resolve(grid, ColumnType.NUMBER, 'other'), projected?.template)
  })
})

describe('DataListGridComponent list value input overrides', () => {
  it.each(Object.values(ColumnType))(
    'given a %s input override and a template of that type forwarded by the parent, when a column of that type is resolved, then the input override wins',
    async (columnType) => {
      const override = marker(`override-${columnType}`)
      const fixture = await createFixture({
        ...overrideFor(columnType, override),
        parents: [named(CONTENT_NAMES[columnType], marker(`forwarded-${columnType}`))],
        projectColumnTemplates: false,
      })
      const grid = gridOf(fixture)
      await setColumns(fixture, [{ id: 'other', nameKey: 'OCX_DATA_TABLE.HEADER', columnType }])

      await expectSameTemplate(resolve(grid, columnType, 'other'), override)
    }
  )

  it.each([ColumnType.NUMBER, ColumnType.DATE])(
    'given a %s input override and a projected template of that type, when a column of that type is resolved, then the input override wins',
    async (columnType) => {
      const override = marker(`override-${columnType}`)
      const fixture = await createFixture(overrideFor(columnType, override))
      const grid = gridOf(fixture)
      await setColumns(fixture, [{ id: 'other', nameKey: 'OCX_DATA_TABLE.HEADER', columnType }])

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
      await setColumns(fixture, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType }])

      await expectSameTemplate(resolve(grid, columnType, 'other'), forwarded)
    }
  )

  it('given a projected template and a template forwarded by the parent for the same name, when a column of that type is resolved, then the projected template wins', async () => {
    const forwarded = marker('parent-number')
    const fixture = await createFixture({ parents: [named(CONTENT_NAMES[ColumnType.NUMBER], forwarded)] })
    const grid = gridOf(fixture)
    await setColumns(fixture, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }])
    const projected = grid.templates().find((template) => template.name === CONTENT_NAMES[ColumnType.NUMBER])

    await expectSameTemplate(resolve(grid, ColumnType.NUMBER, 'other'), projected?.template)
  })
})
