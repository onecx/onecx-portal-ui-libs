import { TestBed } from '@angular/core/testing'
import { TranslateService } from '@ngx-translate/core'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { firstValueFrom } from 'rxjs'
import { ColumnType } from '../../model/column-type.model'
import { DataSortDirection } from '../../model/data-sort-direction'
import { DataTableColumn } from '../../model/data-table-column.model'
import { Filter, FilterType } from '../../model/filter.model'
import { Row } from '../data-table/data-table.component'
import { DataSortBase } from './data-sort-base'

const column = (id: string, columnType: ColumnType): DataTableColumn => ({ id, columnType, nameKey: id })
const ids = (rows: { id: string | number }[]) => rows.map((row) => row.id)

describe('DataSortBase', () => {
  let translateService: TranslateService
  const createSorter = (locale = 'en') => new DataSortBase(locale, translateService)
  interface SortOptions {
    type?: ColumnType
    direction?: DataSortDirection
    locale?: string
    serverSide?: boolean
    translations?: Record<string, Record<string, string>>
  }

  const sortRows = (rows: Row[], sortColumn: string, options: SortOptions = {}) =>
    createSorter(options.locale).sortItems(
      [rows, sortColumn, options.direction ?? DataSortDirection.ASCENDING, options.translations ?? {}],
      [column('other', ColumnType.TRANSLATION_KEY), column(sortColumn || 'name', options.type ?? ColumnType.STRING)],
      !options.serverSide
    )
  const sortedIds = (rows: Row[], sortColumn: string, options?: SortOptions) => ids(sortRows(rows, sortColumn, options))

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideTranslateTestingService({ en: { A: { KEY: 'Alpha' }, B: { KEY: 'Beta' }, C: { KEY: 'Gamma' } } }),
      ],
    })
    translateService = TestBed.inject(TranslateService)
    await firstValueFrom(translateService.use('en'))
  })

  describe('translating the values of translation key columns', () => {
    const keyColumn = (id: string) => column(id, ColumnType.TRANSLATION_KEY)
    const columns = [keyColumn('status'), column('name', ColumnType.STRING), keyColumn('kind')]
    const rows: Row[] = [
      { id: 1, status: 'A.KEY', name: 'B.KEY', kind: 'C.KEY' },
      { id: 2, status: 'B.KEY', name: 'x' },
    ]

    it.each([
      ['filtering', true, false],
      ['sorting', false, true],
    ])(
      'given client-side %s, when the rows are translated, then each translation key column maps its keys to texts',
      async (_name, clientSideFiltering, clientSideSorting) => {
        const translations = await firstValueFrom(
          createSorter().translateItems(rows, columns, clientSideFiltering, clientSideSorting)
        )

        expect(translations).toStrictEqual({
          status: { 'A.KEY': 'Alpha', 'B.KEY': 'Beta' },
          kind: { 'C.KEY': 'Gamma', '': undefined },
        })
      }
    )

    it('given client-side filtering, when the rows are translated, then only the keys of the rows are requested', async () => {
      const get = vi.spyOn(translateService, 'get')

      await firstValueFrom(createSorter().translateItems(rows, columns, true, false))

      expect(get.mock.calls).toEqual([[['A.KEY', 'B.KEY', 'C.KEY']]])
    })

    it.each([
      ['neither client-side filtering nor sorting', rows, false],
      ['no row with a translation key', [{ id: 1 }], true],
    ])('given %s, when the rows are translated, then nothing is translated', async (_name, items, clientSide) => {
      const get = vi.spyOn(translateService, 'get')

      const translations = await firstValueFrom(createSorter().translateItems(items, columns, clientSide, clientSide))

      expect({ translations, requests: get.mock.calls }).toEqual({ translations: {}, requests: [] })
    })
  })

  describe('filtering rows', () => {
    const rows: Row[] = [
      { id: 1, status: 'open', owner: 'ann', count: 1 },
      { id: 2, status: 'closed', owner: 'ann', count: 2 },
      { id: 3, status: 'open', owner: 'bob', count: null },
      { id: 4, status: '', owner: 'bob' },
    ]
    const filteredIds = (filters: Filter[]) => ids(createSorter().filterItems([rows, filters], true))
    const equals = (columnId: string, value: unknown): Filter => ({ columnId, value, filterType: FilterType.EQUALS })

    it('given server-side filtering, when rows are filtered, then all rows are returned unchanged', () => {
      expect(createSorter().filterItems([rows, [equals('status', 'open')]], false)).toBe(rows)
    })

    it('given an equals filter, when rows are filtered, then only rows with that value stay', () => {
      expect(filteredIds([equals('status', 'open')])).toEqual([1, 3])
    })

    it('given a filter without a type, when rows are filtered, then it filters by equality', () => {
      expect(filteredIds([{ columnId: 'status', value: 'closed' }])).toEqual([2])
    })

    it('given an equals filter with a number, when rows are filtered, then the row with that number stays', () => {
      expect(filteredIds([equals('count', 2)])).toEqual([2])
    })

    it('given two filters on the same column, when rows are filtered, then rows matching either one stay', () => {
      expect(filteredIds([equals('status', 'open'), equals('status', 'closed')])).toEqual([1, 2, 3])
    })

    it('given filters on two columns, when rows are filtered, then only rows matching both stay', () => {
      expect(filteredIds([equals('status', 'open'), equals('owner', 'ann'), equals('owner', 'none')])).toEqual([1])
    })

    it.each([
      [true, 'count', [1, 2]],
      [false, 'status', [4]],
    ])('given is-not-empty %s on column %s, when rows are filtered, then rows %j stay', (value, columnId, expected) => {
      expect(filteredIds([{ columnId, filterType: FilterType.IS_NOT_EMPTY, value }])).toEqual(expected)
    })

    it('given a filter type that client-side filtering does not support, when rows are filtered, then all rows stay', () => {
      expect(filteredIds([{ columnId: 'status', filterType: FilterType.CONTAINS, value: 'pen' }])).toEqual([1, 2, 3, 4])
    })
  })

  describe('sorting rows', () => {
    const rowsWith = (columnId: string, values: unknown[]): Row[] =>
      values.map((value, id) => ({ id, [columnId]: value }))
    const names = rowsWith('name', ['Charlie', 'alpha', 'Bravo'])
    const withMissing = rowsWith('v', ['b', undefined, 'a'])
    const keyRows = rowsWith('status', ['A.KEY', 'B.KEY'])
    const numbers = rowsWith('n', ['10', '9', '100'])
    const dates = rowsWith('d', [new Date('2024-03-01'), new Date('2023-01-01'), new Date('2025-01-01')])

    it.each([
      [DataSortDirection.ASCENDING, [1, 2, 0]],
      [DataSortDirection.DESCENDING, [0, 2, 1]],
    ])(
      'given a string column, when sorted %s, then the rows are in alphabetical order ignoring case',
      (direction, expected) => {
        expect(sortedIds(names, 'name', { direction })).toEqual(expected)
      }
    )

    it('given a string column, when sorted, then the given rows keep their order', () => {
      sortRows(names, 'name')

      expect(ids(names)).toEqual([0, 1, 2])
    })

    it('given the locale sv, when a string column is sorted ascending, then the Swedish alphabet is used', () => {
      expect(sortedIds(rowsWith('name', ['ä', 'z']), 'name', { locale: 'sv' })).toEqual([1, 0])
    })

    it('given a number column with numbers as text, when sorted ascending, then the rows are in numeric order', () => {
      expect(sortedIds(numbers, 'n', { type: ColumnType.NUMBER, locale: 'de' })).toEqual([1, 0, 2])
    })

    it('given a column that mixes texts and numbers, when sorted ascending, then the numbers are compared as text', () => {
      expect(sortedIds(rowsWith('v', ['abc', 5]), 'v')).toEqual([1, 0])
    })

    it.each([ColumnType.DATE, ColumnType.RELATIVE_DATE])(
      'given a %s column, when sorted ascending, then the rows are in chronological order',
      (type) => {
        expect(sortedIds(dates, 'd', { type })).toEqual([1, 0, 2])
      }
    )

    it('given a date column, when sorted descending, then the rows are in reverse chronological order', () => {
      const direction = DataSortDirection.DESCENDING

      expect(sortedIds(dates, 'd', { type: ColumnType.DATE, direction })).toEqual([2, 0, 1])
    })

    it.each([
      ['a text before a date', ['2024-01-01', new Date('2024-03-01')]],
      ['a date before a text', [new Date('2024-03-01'), '2024-01-01']],
    ])('given a date column with %s, when sorted, then both rows are returned', (_name, values) => {
      expect(sortedIds(rowsWith('d', values), 'd', { type: ColumnType.DATE })).toHaveLength(2)
    })

    it.each([DataSortDirection.ASCENDING, DataSortDirection.DESCENDING])(
      'given two rows with the same date, when sorted %s, then they keep their order',
      (direction) => {
        const rows = rowsWith('d', [new Date('2024-03-01'), new Date('2024-03-01')])

        expect(sortedIds(rows, 'd', { type: ColumnType.DATE, direction })).toEqual([0, 1])
      }
    )

    it.each([
      [DataSortDirection.ASCENDING, [1, 2, 0]],
      [DataSortDirection.DESCENDING, [0, 2, 1]],
    ])(
      'given a row without a value, when sorted %s, then it is treated as the smallest value',
      (direction, expected) => {
        expect(sortedIds(withMissing, 'v', { direction })).toEqual(expected)
      }
    )

    it('given two rows without a value, when they are compared, then they are equal', () => {
      const compare = createSorter().createCompareFunction({}, 'v', DataSortDirection.ASCENDING)

      expect(compare({ id: 1 }, { id: 2 })).toBe(0)
    })

    it('given the sort direction NONE, when two different rows are compared, then they are equal', () => {
      const compare = createSorter().createCompareFunction({ a: 'a', b: 'b' }, 'v', DataSortDirection.NONE)

      expect(compare({ v: 'a' }, { v: 'b' })).toBe(0)
    })

    it('given the sort direction NONE, when sorted, then the rows keep their order', () => {
      expect(sortedIds(names, 'name', { direction: DataSortDirection.NONE })).toEqual([0, 1, 2])
    })

    it.each([
      ['server-side sorting', 'name', true],
      ['no sort column', '', false],
    ])('given %s, when sorted, then the given rows are returned unchanged', (_name, sortColumn, serverSide) => {
      expect(sortRows(names, sortColumn, { serverSide })).toBe(names)
    })

    it('given a sort column that is not among the columns, when sorted, then the rows are sorted as text', () => {
      const sorted = createSorter().sortItems([names, 'name', DataSortDirection.ASCENDING, {}], [], true)

      expect(ids(sorted)).toEqual([1, 2, 0])
    })

    it('given a translation key column, when sorted, then the rows are ordered by the translated texts', () => {
      const translations = { status: { 'A.KEY': 'Zulu', 'B.KEY': 'Alpha' } }

      expect(sortedIds(keyRows, 'status', { type: ColumnType.TRANSLATION_KEY, translations })).toEqual([1, 0])
    })
  })

  it('given rows with nested objects, when they are flattened, then each nested value gets a dotted key', () => {
    expect(createSorter().flattenItems([{ id: 1, a: { b: 1 } }])).toEqual([{ id: 1, 'a.b': 1 }])
  })
})
