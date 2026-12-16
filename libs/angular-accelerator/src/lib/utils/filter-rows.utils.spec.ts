import { ColumnType } from '../model/column-type.model'
import { DataTableColumn } from '../model/data-table-column.model'
import type { Filter } from '../model/filter.model'
import { filterRows } from './filter-rows.utils'

const column = (overrides: Partial<DataTableColumn> = {}): DataTableColumn =>
  ({ id: 'c1', nameKey: 'C1', columnType: ColumnType.STRING, filterable: true, ...overrides }) as DataTableColumn

const filter = (overrides: Partial<Filter>): Filter => ({ columnId: 'c1', value: 'abc', ...overrides }) as Filter

describe('filterRows', () => {
  it('should name a row after the column it filters and the value it filters for', () => {
    const rows = filterRows([filter({ columnId: 'cName', value: 'abc' })], [column({ id: 'cName', nameKey: 'NAME' })])
    expect(rows).toEqual([{ id: 'cName-abc', column: 'NAME', value: 'abc', valueColumnId: 'cName' }])
  })

  it('should take no row for a filter whose column is gone', () => {
    const rows = filterRows([filter({ columnId: 'c1' }), filter({ columnId: 'removed' })], [column({ id: 'c1' })])
    expect(rows).toHaveLength(1)
  })

  it('should order the rows after the columns, not after the filters', () => {
    const columns = [column({ id: 'cFirst' }), column({ id: 'cSecond' }), column({ id: 'cThird' })]
    const rows = filterRows(
      [filter({ columnId: 'cThird' }), filter({ columnId: 'cFirst' }), filter({ columnId: 'cSecond' })],
      columns
    )
    expect(rows.map((row) => row.valueColumnId)).toEqual(['cFirst', 'cSecond', 'cThird'])
  })

  it('should leave the order of the given filters and columns alone', () => {
    expect(filterRows([], [column()])).toEqual([])
  })
})
