import { combineLatest, debounceTime, map } from 'rxjs'
import type { TemplateRef } from '@angular/core'
import type { Observable } from 'rxjs'
import type { PrimeTemplate } from '@openng/optimus-ui/api'
import type { DataTableColumn } from '../../model/data-table-column.model'
import { findTemplate } from '../../utils/template.utils'
import { ColumnType } from '../../model/column-type.model'

/**
 * The template names the filter view looks up for the value templates of a chip and of a panel
 * table cell, per column type, together with the ids of the column specific overrides.
 */
export interface FilterViewTemplateNames {
  idSuffix: Array<string>
  templateNames: Record<ColumnType, Array<string>>
}

export const CHIP_TEMPLATE_NAMES: FilterViewTemplateNames = {
  idSuffix: ['IdFilterChip', 'IdTableFilterCell', 'IdTableCell'],
  templateNames: {
    [ColumnType.DATE]: ['dateFilterChipValue', 'dateTableFilterCell', 'dateTableCell', 'defaultDateValue'],
    [ColumnType.NUMBER]: ['numberFilterChipValue', 'numberTableFilterCell', 'numberTableCell', 'defaultNumberValue'],
    [ColumnType.RELATIVE_DATE]: [
      'relativeDateFilterChipValue',
      'relativeDateTableFilterCell',
      'relativeDateTableCell',
      'defaultRelativeDateValue',
    ],
    [ColumnType.TRANSLATION_KEY]: [
      'translationKeyFilterChipValue',
      'translationKeyTableFilterCell',
      'translationKeyTableCell',
      'defaultTranslationKeyValue',
    ],
    [ColumnType.STRING]: ['stringFilterChipValue', 'stringTableFilterCell', 'stringTableCell', 'defaultStringValue'],
  },
}

export const TABLE_TEMPLATE_NAMES: FilterViewTemplateNames = {
  idSuffix: ['IdFilterViewCell', 'IdTableFilterCell', 'IdTableCell'],
  templateNames: {
    [ColumnType.DATE]: ['dateFilterViewCell', 'dateTableFilterCell', 'dateTableCell', 'defaultDateValue'],
    [ColumnType.NUMBER]: ['numberFilterViewCell', 'numberTableFilterCell', 'numberTableCell', 'defaultNumberValue'],
    [ColumnType.RELATIVE_DATE]: [
      'relativeDateFilterViewCell',
      'relativeDateTableFilterCell',
      'relativeDateTableCell',
      'defaultRelativeDateValue',
    ],
    [ColumnType.TRANSLATION_KEY]: [
      'translationKey',
      'translationKeyTableFilterCell',
      'translationKeyTableCell',
      'defaultTranslationKeyValue',
    ],
    [ColumnType.STRING]: ['stringFilterViewCell', 'stringTableFilterCell', 'stringTableCell', 'defaultStringValue'],
  },
}

/**
 * The value template of every given column, resolved from the templates the view declares itself
 * and the ones its caller passed in. A column specific template wins over the one of its type.
 *
 * The lookup is cached per column, so asking twice for the same column returns the same stream
 * instead of starting a new one.
 */
export class ColumnTemplateResolver {
  private readonly cache: Record<string, ResolvedTemplate> = {}

  private readonly defaultTemplates$: Observable<readonly PrimeTemplate[] | undefined>
  private readonly inputTemplates$: Observable<readonly PrimeTemplate[] | null | undefined>

  constructor(
    defaultTemplates$: Observable<readonly PrimeTemplate[] | undefined>,
    inputTemplates$: Observable<readonly PrimeTemplate[] | null | undefined>
  ) {
    this.defaultTemplates$ = defaultTemplates$
    this.inputTemplates$ = inputTemplates$
  }

  /** The value template of one column, or undefined when there is no column to look up. */
  resolve(names: FilterViewTemplateNames, columns: DataTableColumn[]): ColumnTemplates | undefined {
    const perColumn = columns.map((column) => this.resolveForColumn(names, column))
    if (perColumn.length === 0) {
      return undefined
    }
    return combineLatest(perColumn).pipe(map((values) => byColumnId(columns, values)))
  }

  private resolveForColumn(names: FilterViewTemplateNames, column: DataTableColumn): ResolvedTemplate {
    if (!this.cache[column.id]) {
      this.cache[column.id] = combineLatest([this.defaultTemplates$, this.inputTemplates$]).pipe(
        map(([declared, passedIn]) =>
          this.preferredTemplate(names, column, [...(declared ?? []), ...(passedIn ?? [])])
        ),
        debounceTime(50)
      )
    }
    return this.cache[column.id]
  }

  private preferredTemplate(
    names: FilterViewTemplateNames,
    column: DataTableColumn,
    templates: readonly PrimeTemplate[]
  ): TemplateRef<any> | null {
    const all = [...templates]
    const columnTemplate = findTemplate(
      all,
      names.idSuffix.map((suffix) => column.id + suffix)
    )?.template
    if (columnTemplate) {
      return columnTemplate
    }
    return findTemplate(all, names.templateNames[column.columnType])?.template ?? null
  }
}

/** The template of one column: null when neither a column specific nor a typed template exists. */
export type ResolvedTemplate = Observable<TemplateRef<any> | null>

/** The templates of the columns that were asked for, as one stream of a column keyed record. */
export type ColumnTemplates = Observable<Record<string, TemplateRef<any> | null>>

/** Pairs every column with the template that was resolved for it. */
function byColumnId(columns: DataTableColumn[], values: Array<TemplateRef<any> | null>) {
  const result: Record<string, TemplateRef<any> | null> = {}
  columns.forEach((column, index) => (result[column.id] = values[index]))
  return result
}
