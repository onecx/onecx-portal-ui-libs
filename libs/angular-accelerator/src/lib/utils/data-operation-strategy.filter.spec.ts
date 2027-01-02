import { ColumnType } from '../model/column-type.model'
import { DataTableColumn } from '../model/data-table-column.model'
import { FilterType } from '../model/filter.model'
import { DataOperationStrategy } from './data-operation-strategy'

// The operators work on the column `n` only, so a strategy given another column matches and merges nothing.
class TextStrategy extends DataOperationStrategy {
  override equals(column: DataTableColumn, value: unknown, target: unknown): boolean {
    return column.id === 'n' && value === target
  }

  override compare(a: unknown, b: unknown, column: DataTableColumn): number {
    return column.id === 'n' ? String(a).localeCompare(String(b), 'en', { sensitivity: 'base' }) : 1
  }
}

const columns: DataTableColumn[] = [
  { id: 'other', nameKey: 'Other', columnType: ColumnType.STRING },
  { id: 'n', nameKey: 'Name', columnType: ColumnType.STRING },
]
const items = [{ n: 'a' }, { n: 'A' }, { n: 'b' }, { n: 'a' }]

describe('DataOperationStrategy filtering', () => {
  const strategy = new TextStrategy()

  it('given an equals filter when filtering then only matching items remain', () => {
    const result = strategy.filter(items, { columnId: 'n', filterType: FilterType.EQUALS, value: 'a' }, columns)

    expect(result).toStrictEqual([{ n: 'a' }, { n: 'a' }])
  })

  it('given a filter without type when filtering then all items remain', () => {
    const result = strategy.filter(items, { columnId: 'n', value: 'a' }, columns)

    expect(result).toStrictEqual(items)
  })

  it('given a filter for an unknown column when filtering then all items remain', () => {
    const result = strategy.filter(items, { columnId: 'n', filterType: FilterType.EQUALS, value: 'a' }, [])

    expect(result).toStrictEqual(items)
  })

  it('given values the strategy treats as equal when listing options then the first of each is kept', () => {
    const result = strategy.filterOptions(items, { columnId: 'n' }, columns)

    expect(result).toStrictEqual(['a', 'b'])
  })

  it('given an unknown column when listing options then every value is an option', () => {
    const result = strategy.filterOptions(items, { columnId: 'n' }, [])

    expect(result).toStrictEqual(['a', 'A', 'b', 'a'])
  })
})
