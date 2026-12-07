import { ColumnType } from '../model/column-type.model'
import { DataTableColumn } from '../model/data-table-column.model'
import { filterValueLabel } from './filter-value-label.utils'

const column = (overrides: Partial<DataTableColumn> = {}): DataTableColumn =>
  ({ id: 'c1', nameKey: 'C1', columnType: ColumnType.STRING, filterable: true, ...overrides }) as DataTableColumn

const YES = 'OCX_FILTER_VIEW.FILTER_YES'
const NO = 'OCX_FILTER_VIEW.FILTER_NO'
const translations: Record<string, string> = { 'STATUS.ACTIVE': 'Active', [YES]: 'Yes', [NO]: 'No' }
const translate = (key: string): string | undefined => translations[key]

const context = (overrides: Partial<Parameters<typeof filterValueLabel>[1]> = {}) => ({
  columns: [column(), column({ id: 'cNumber', columnType: ColumnType.NUMBER })],
  translate,
  locale: 'en',
  ...overrides,
})

describe('filterValueLabel', () => {
  it('should return plain strings and numbers as they are shown', () => {
    expect(filterValueLabel({ value: 'abc', valueColumnId: 'c1' }, context())).toBe('abc')
    expect(filterValueLabel({ value: 42, valueColumnId: 'cNumber' }, context())).toBe('42')
  })

  it('should name a boolean by the yes/no text instead of true or false', () => {
    const labels = [true, false].map((value) => filterValueLabel({ value, valueColumnId: 'c1' }, context()))
    expect(labels).toEqual(['Yes', 'No'])
    // the two answers get different names, so the two rows stay distinguishable
    expect(new Set(labels).size).toBe(2)
  })

  it('should keep the key when the yes/no text is not loaded yet', () => {
    const notLoaded = (): string | undefined => undefined
    expect(filterValueLabel({ value: true, valueColumnId: 'c1' }, context({ translate: notLoaded }))).toBe(
      'OCX_FILTER_VIEW.FILTER_YES'
    )
    expect(
      filterValueLabel({ value: 'STATUS.ACTIVE', valueColumnId: 'cStatus' }, context({ translate: notLoaded }))
    ).toBe('STATUS.ACTIVE')
  })

  it('should name a translation key column by its translated text, never by the raw key', () => {
    const columns = [column({ id: 'cStatus', columnType: ColumnType.TRANSLATION_KEY })]
    expect(filterValueLabel({ value: 'STATUS.ACTIVE', valueColumnId: 'cStatus' }, context({ columns }))).toBe('Active')
  })

  it('should keep the text of a key that has no translation', () => {
    const columns = [column({ id: 'cStatus', columnType: ColumnType.TRANSLATION_KEY })]
    expect(filterValueLabel({ value: 'STATUS.UNKNOWN', valueColumnId: 'cStatus' }, context({ columns }))).toBe(
      'STATUS.UNKNOWN'
    )
    expect(filterValueLabel({ value: '  ', valueColumnId: 'cStatus' }, context({ columns }))).toBeUndefined()
  })

  it('should return undefined for values that are not plain text', () => {
    expect(filterValueLabel({ value: { a: 1 }, valueColumnId: 'c1' }, context())).toBeUndefined()
    expect(filterValueLabel({ value: new Date(), valueColumnId: 'c1' }, context())).toBeUndefined()
    expect(filterValueLabel({ value: '   ', valueColumnId: 'c1' }, context())).toBeUndefined()
  })

  it('should fall back to the plain text when the column is unknown', () => {
    expect(filterValueLabel({ value: 'abc', valueColumnId: 'missing' }, context())).toBe('abc')
  })
})
