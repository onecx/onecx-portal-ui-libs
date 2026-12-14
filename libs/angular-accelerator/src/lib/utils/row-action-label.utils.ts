import { isDevMode } from '@angular/core'
import { ColumnType } from '../model/column-type.model'
import { DataAction } from '../model/data-action'
import { DataTableColumn } from '../model/data-table-column.model'
import { ObjectUtils } from './objectutils'

function toLabel(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value).trim()
  }
  return ''
}

/**
 * Determines a human readable label for a row, used to build unique accessible names for
 * row-level buttons (e.g. "Edit: Product A").
 * The first candidate field that yields a non-empty string or number value wins; the row `id` is the last resort.
 *
 * @param row the row object
 * @param candidateFields field ids in order of preference (undefined/empty entries are skipped)
 * @returns the row label or an empty string if none could be determined
 */
export function getRowLabel(row: any, candidateFields: (string | undefined | null)[]): string {
  if (!row) return ''
  for (const field of candidateFields) {
    if (!field) continue
    const label = toLabel(ObjectUtils.resolveFieldData(row, field))
    if (label) return label
  }
  return toLabel(row['id'])
}

/**
 * Determines a human readable label for a row from the given candidate fields only (no fallback to the row id).
 * The first candidate field that yields a non-empty string or number value wins.
 *
 * @param row the row object
 * @param candidateFields field ids in order of preference (undefined/empty entries are skipped)
 * @returns the row label or an empty string if none could be determined
 */
export function getRowLabelFromFields(row: any, candidateFields: (string | undefined | null)[]): string {
  if (!row) return ''
  for (const field of candidateFields) {
    if (!field) continue
    const label = toLabel(ObjectUtils.resolveFieldData(row, field))
    if (label) return label
  }
  return ''
}

/**
 * Default maximum length of a row label used in accessible names.
 */
export const MAX_ROW_LABEL_LENGTH = 100

/**
 * Collapses whitespace and shortens a label to at most `maxLength` characters (ending with an ellipsis if shortened).
 *
 * @param label the label to shorten
 * @param maxLength the maximum length of the returned label
 * @returns the shortened label
 */
export function truncateLabel(label: string, maxLength = MAX_ROW_LABEL_LENGTH): string {
  const normalized = label.replaceAll(/\s+/g, ' ').trim()
  if (normalized.length <= maxLength) return normalized
  return `${normalized.slice(0, maxLength - 1).trimEnd()}\u2026`
}

const warnedActionIds = new Set<unknown>()

/**
 * Logs a warning (dev mode only) for every action that has no (non-empty) `labelKey`.
 * Such actions would otherwise render a button without an accessible name.
 * Each action is warned about only once: repeated input sets (e.g. when a view is
 * re-created on a layout switch) must not log the same warning again. Actions without
 * an id are always warned about.
 *
 * @param actions the actions to check; missing or non-array inputs are ignored
 */
export function warnOnActionsWithoutLabelKey(actions: DataAction[]): void {
  if (!isDevMode() || !Array.isArray(actions)) return
  actions
    .filter((action) => !action.labelKey)
    .forEach((action) => {
      if (action.id != null) {
        if (warnedActionIds.has(action.id)) return
        warnedActionIds.add(action.id)
      }
      const actionName = action.id != null ? ` "${action.id}"` : ''
      console.warn(
        `Row action${actionName} has no labelKey. A generic fallback label is used for its accessible name; please provide a labelKey.`
      )
    })
}

/**
 * Clears the memory of already warned actions. Only intended for tests.
 */
export function resetWarnedActionIds(): void {
  warnedActionIds.clear()
}

function isLabelColumnType(column: DataTableColumn): boolean {
  return !column.columnType || column.columnType === ColumnType.STRING || column.columnType === ColumnType.NUMBER
}

/**
 * Returns the ids of the columns whose values are suitable as a row label
 * (plain text or numbers; no translation keys, dates or relative dates).
 */
export function getLabelColumnIds(columns: DataTableColumn[]): string[] {
  return columns.filter(isLabelColumnType).map((c) => c.id)
}

/**
 * Tells whether a column id may be used as a row label candidate.
 * Ids that are not declared as a column are kept, because e.g. the title and subtitle lines
 * of a grid are not always backed by a column.
 *
 * @param id the candidate column id
 * @param columns the columns of the data table or grid
 * @returns true if the id can serve as a label candidate
 */
export function isLabelField(id: string | undefined, columns: DataTableColumn[]): boolean {
  return !id || !columns.some((c) => c.id === id) || getLabelColumnIds(columns).includes(id)
}
