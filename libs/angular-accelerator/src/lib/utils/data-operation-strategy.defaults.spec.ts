import { ColumnType } from '../model/column-type.model'
import { DataTableColumn } from '../model/data-table-column.model'
import { FilterType } from '../model/filter.model'
import { DataOperationStrategy } from './data-operation-strategy'

class BareStrategy extends DataOperationStrategy {}

const column: DataTableColumn = { id: 'a.b', nameKey: 'Name', columnType: ColumnType.STRING }

describe('DataOperationStrategy defaults', () => {
  it.each(Object.values(FilterType))(
    'given no override when a %s filter is applied then every item matches',
    (filterType) => {
      const items = [{ a: { b: 'x' } }, { a: { b: '' } }]

      const result = new BareStrategy().filter(items, { columnId: 'a.b', filterType, value: 'y' }, [column])

      expect(result).toStrictEqual(items)
    }
  )

  it('given no override when two values are compared then they count as equal', () => {
    expect(new BareStrategy().compare(1, 2, column)).toBe(0)
  })

  it('given a dotted column id when an item is mapped then the nested value is returned', () => {
    expect(new BareStrategy().mapHaystackItemToValue({ a: { b: 3 } }, { columnId: 'a.b' })).toBe(3)
  })
})
