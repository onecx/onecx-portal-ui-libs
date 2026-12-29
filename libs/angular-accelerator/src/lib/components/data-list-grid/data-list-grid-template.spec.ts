import { ColumnType } from '../../model/column-type.model'
import {
  CONTENT_NAMES,
  DEFAULT_NAMES,
  HostOverrides,
  createFixture,
  expectSameTemplate,
  gridOf,
  marker,
  named,
  resolve,
  setColumns,
} from './data-list-grid-template.spec-setup'

// Every test builds the full grid inside a host component. Under parallel-worker CPU contention the
// render can exceed Jest's 5s default, so the ceiling is raised to keep the assertions deterministic.
jest.setTimeout(60000)

describe('DataListGridComponent list value template resolution', () => {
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

  it('given a string list value input override and a projected template, when a string column is resolved, then the input wins', async () => {
    const override = marker('string-override')
    const fixture = await createFixture({ string: override })
    const grid = gridOf(fixture)
    await setColumns(fixture, [{ id: 'text', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.STRING }])

    await expectSameTemplate(resolve(grid, ColumnType.STRING, 'text'), override)
  })

  it('given a number list value input override and a projected template, when a number column is resolved, then the input wins', async () => {
    const override = marker('number-override')
    const fixture = await createFixture({ number: override })
    const grid = gridOf(fixture)
    await setColumns(fixture, [{ id: 'amount', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.NUMBER }])

    await expectSameTemplate(resolve(grid, ColumnType.NUMBER, 'other'), override)
  })

  it('given a date list value input override and a projected template, when a date column is resolved, then the input wins', async () => {
    const override = marker('date-override')
    const fixture = await createFixture({ date: override })
    const grid = gridOf(fixture)
    await setColumns(fixture, [{ id: 'birthDate', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.DATE }])

    await expectSameTemplate(resolve(grid, ColumnType.DATE, 'birthDate'), override)
  })

  it('given a relative date list value input override and a projected template, when a relative date column is resolved, then the input wins', async () => {
    const override = marker('relative-date-override')
    const fixture = await createFixture({ relativeDate: override })
    const grid = gridOf(fixture)
    await setColumns(fixture, [
      { id: 'updatedAt', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.RELATIVE_DATE },
    ])

    await expectSameTemplate(resolve(grid, ColumnType.RELATIVE_DATE, 'updatedAt'), override)
  })

  it('given a translation key list value input override and a projected template, when a translation key column is resolved, then the input wins', async () => {
    const override = marker('translation-key-override')
    const fixture = await createFixture({ translationKey: override })
    const grid = gridOf(fixture)
    await setColumns(fixture, [
      { id: 'status', nameKey: 'OCX_DATA_TABLE.HEADER', columnType: ColumnType.TRANSLATION_KEY },
    ])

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
