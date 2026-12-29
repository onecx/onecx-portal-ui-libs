import { ColumnType } from '../model/column-type.model'
import type { DataTableColumn } from '../model/data-table-column.model'
import { formatFilterValueLabel } from './filter.utils'

/** The two facts an accessible name needs from a row of the filter panel table. */
export interface FilterValueLabelRow {
  value: unknown
  valueColumnId: unknown
}

export interface FilterValueLabelContext {
  columns: DataTableColumn[]
  /** Resolves a translation key synchronously; returns undefined while the translation is loading. */
  translate: (key: string) => string | undefined
  /** Locale the dates of the data table are formatted with. */
  locale: string
}

const YES_KEY = 'OCX_FILTER_VIEW.FILTER_YES'
const NO_KEY = 'OCX_FILTER_VIEW.FILTER_NO'

/**
 * Names the value of a filter row the way the data table shows it, so that the accessible name of
 * the remove button of that row matches the text the user can see in it.
 *
 * Returns undefined for a value that cannot be represented as plain text (an object, a date
 * object); the caller then uses a generic name instead of a wrong or empty one.
 */
export function filterValueLabel(row: FilterValueLabelRow, context: FilterValueLabelContext): string | undefined {
  if (typeof row.value === 'boolean') {
    return answerLabel(row.value ? YES_KEY : NO_KEY, context.translate)
  }
  if (typeof row.value !== 'string' && typeof row.value !== 'number') {
    return undefined
  }
  const column = context.columns.find((candidate) => candidate.id === row.valueColumnId)
  return column ? columnValueLabel(column, row.value, context) : plainText(row.value)
}

/**
 * Names a value by its translation, falling back to the key while the translation is not loaded, so
 * a name is never empty. A boolean uses this too: it is shown as a yes/no answer, never as
 * "true"/"false", which also keeps a row filtering for yes and one for no apart by name.
 */
function answerLabel(key: string, translate: (key: string) => string | undefined): string | undefined {
  const trimmed = key.trim()
  return trimmed ? (translate(trimmed) ?? trimmed) : undefined
}

function columnValueLabel(
  column: DataTableColumn,
  value: string | number,
  context: FilterValueLabelContext
): string | undefined {
  if (column.columnType === ColumnType.TRANSLATION_KEY) {
    return answerLabel(String(value), context.translate)
  }
  return plainText(formatFilterValueLabel(column, value, context.locale))
}

function plainText(value: string | number): string | undefined {
  const text = String(value).trim()
  return text || undefined
}
