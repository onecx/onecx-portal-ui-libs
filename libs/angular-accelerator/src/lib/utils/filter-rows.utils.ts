import { ColumnType } from '../model/column-type.model'
import type { DataTableColumn } from '../model/data-table-column.model'
import type { Filter } from '../model/filter.model'

/** One row of the filter panel table, named after the column it filters and the value it filters for. */
export interface FilterRow {
  id: string
  column: string
  value: unknown
  valueColumnId: string
}

/**
 * Turns the active filters into the rows of the filter panel table. A filter whose column is gone
 * takes no row, and the rows keep the order of the columns they filter, not of the filter list.
 */
export function filterRows(filters: Filter[], columns: DataTableColumn[]): FilterRow[] {
  const rows = filters.map((filter) => toRow(filter, columns)).filter((row): row is FilterRow => row !== undefined)
  return sortByColumn(rows, columns)
}

function toRow(filter: Filter, columns: DataTableColumn[]): FilterRow | undefined {
  const column = columns.find((candidate) => candidate.id === filter.columnId)
  if (!column) {
    return undefined
  }
  return {
    id: `${filter.columnId}-${filter.value}`,
    column: column.nameKey,
    value: filter.value,
    valueColumnId: column.id,
  }
}

function sortByColumn(rows: FilterRow[], columns: DataTableColumn[]): FilterRow[] {
  const columnIds = columns.map((column) => column.id)
  return rows.slice().sort((a, b) => columnIds.indexOf(a.valueColumnId) - columnIds.indexOf(b.valueColumnId))
}
/**
 * The fixed columns the filter panel table shows in front of the filtered columns: which column is
 * filtered, for which value, and the button that removes the row again.
 */
export const PANEL_TABLE_COLUMNS: DataTableColumn[] = [
  { id: 'column', columnType: ColumnType.TRANSLATION_KEY, nameKey: 'OCX_FILTER_VIEW.TABLE.COLUMN_NAME' },
  { id: 'value', columnType: ColumnType.STRING, nameKey: 'OCX_FILTER_VIEW.TABLE.VALUE' },
  { id: 'actions', columnType: ColumnType.STRING, nameKey: 'OCX_FILTER_VIEW.TABLE.ACTIONS' },
]
