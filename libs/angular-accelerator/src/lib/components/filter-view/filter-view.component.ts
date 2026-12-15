import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  Input,
  input,
  LOCALE_ID,
  output,
  signal,
  TemplateRef,
  WritableSignal,
  viewChild,
  viewChildren,
  ChangeDetectionStrategy,
} from '@angular/core'
import { normalizeHeadingLevel } from '../../utils/heading-level.utils'
import { Filter, FilterType } from '../../model/filter.model'
import { DataTableColumn } from '../../model/data-table-column.model'
import type { Observable } from 'rxjs'
import { combineLatest, debounceTime, first, map, mergeMap, tap } from 'rxjs'
import { ColumnType } from '../../model/column-type.model'
import { PrimeTemplate } from '@openng/optimus-ui/api'
import { findTemplate } from '../../utils/template.utils'
import { ObjectUtils } from '../../utils/objectutils'
import { formatFilterValueLabel, getFilterableColumns, limit } from '../../utils/filter.utils'
import { Popover } from '@openng/optimus-ui/popover'
import { Row } from '../data-table/data-table.component'
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop'
import { Button } from '@openng/optimus-ui/button'
import { DataViewStateService } from '../../services/data-view-state.service'
import { LiveAnnouncer } from '@angular/cdk/a11y'
import { TranslateService } from '@ngx-translate/core'
import { DecimalPipe } from '@angular/common'
import { AddFilterDialogComponent } from './add-filter-dialog/add-filter-dialog.component'
import { PortalDialogService } from '../../services/portal-dialog.service'

export type FilterViewDisplayMode = 'chips' | 'button'
export type FilterViewRowDisplayData = {
  id: string
  column: string
  value: unknown
}
export type FilterViewRowDetailData = FilterViewRowDisplayData & {
  valueColumnId: string
}

export interface FilterViewComponentState {
  filters?: Filter[]
}

let nextPanelId = 0

@Component({
  standalone: false,
  selector: 'ocx-filter-view',
  templateUrl: './filter-view.component.html',
  styleUrls: ['./filter-view.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [DataViewStateService],
})
export class FilterViewComponent {
  readonly translateService = inject(TranslateService)
  readonly liveAnnouncer = inject(LiveAnnouncer)
  private readonly destroyRef = inject(DestroyRef)
  private readonly locale = inject(LOCALE_ID)

  ColumnType = ColumnType
  FilterType = FilterType

  private readonly ownService = inject(DataViewStateService)
  private readonly parentService = inject(DataViewStateService, { skipSelf: true, optional: true })
  readonly stateService = this.parentService ?? this.ownService

  @Input()
  set filters(value: Filter[]) {
    this.stateService.filters.set(value)
  }

  @Input()
  set columns(value: DataTableColumn[]) {
    this.stateService.availableColumns.set(value)
  }

  /** Active columns passed by the host; the dialog offers all available columns when unset. */
  readonly activeOrAllColumns = input<DataTableColumn[] | undefined>(undefined)

  readonly displayMode = input<FilterViewDisplayMode>('button')
  readonly selectDisplayedChips = input<(filters: Filter[], columns: DataTableColumn[]) => Filter[]>((filters) =>
    limit(filters, 3, { reverse: true })
  )
  readonly chipStyleClass = input('')
  readonly tableStyle = input<{ [klass: string]: any }>({ 'max-height': '50vh' })
  /**
   * Heading level (1-6) of the filter panel title. Defaults to 2 as the page header renders the level 1 heading.
   */
  readonly panelTitleHeadingLevel = input<number>(2)
  protected readonly panelTitleLevel = computed(() => normalizeHeadingLevel(this.panelTitleHeadingLevel()))
  readonly panelStyle = input<{ [klass: string]: any }>({ 'max-width': '90%' })

  readonly filtered = output<Filter[]>()
  readonly componentStateChanged = output<FilterViewComponentState>()

  readonly columnFilterTableColumns = signal<DataTableColumn[]>([
    {
      id: 'column',
      columnType: ColumnType.TRANSLATION_KEY,
      nameKey: 'OCX_FILTER_VIEW.TABLE.COLUMN_NAME',
    },
    { id: 'value', columnType: ColumnType.STRING, nameKey: 'OCX_FILTER_VIEW.TABLE.VALUE' },
    {
      id: 'actions',
      columnType: ColumnType.STRING,
      nameKey: 'OCX_FILTER_VIEW.TABLE.ACTIONS',
    },
  ])

  readonly panel = viewChild(Popover)
  readonly manageButton = viewChild<Button>('manageButton')

  readonly defaultTemplates = viewChildren(PrimeTemplate)
  readonly defaultTemplates$ = toObservable(this.defaultTemplates)

  readonly trigger = signal<HTMLElement | undefined>(undefined)
  /** Unique per instance so aria-controls never points at another filter view's panel. */
  readonly panelId = `ocxFilterViewPanel-${nextPanelId++}`
  readonly panelPt = { root: { id: this.panelId } }
  readonly panelOpen = signal(false)
  /**
   * ARIA state of the manage button. Set on the inner native button (pass-through of the root element),
   * never on the p-button host, which has no role.
   */
  readonly manageButtonPt = computed(() => ({
    root: {
      'aria-haspopup': 'dialog',
      'aria-expanded': String(this.panelOpen()),
      'aria-controls': this.panelOpen() ? this.panelId : null,
    },
  }))

  private readonly portalDialogService = inject(PortalDialogService)

  readonly filterViewNoSelection = signal<TemplateRef<any> | undefined>(undefined)
  readonly filterViewChipContent = signal<TemplateRef<any> | undefined>(undefined)
  readonly filterViewShowMoreChip = signal<TemplateRef<any> | undefined>(undefined)

  /** Dispatch table for applyTemplate; a Map avoids Object.prototype keys (e.g. 'toString') matching. */
  private readonly templateSignals = new Map<string, WritableSignal<TemplateRef<any> | undefined>>([
    ['filterViewNoSelection', this.filterViewNoSelection],
    ['filterViewChipContent', this.filterViewChipContent],
    ['filterViewShowMoreChip', this.filterViewShowMoreChip],
  ])

  readonly filterableColumns = computed<DataTableColumn[]>(() =>
    getFilterableColumns(this.activeOrAllColumns() ?? this.stateService.availableColumns())
  )

  readonly templates = input<readonly PrimeTemplate[] | null | undefined>(undefined)
  readonly templates$ = toObservable(this.templates)

  readonly columnFilterDataRows = computed(() => {
    const filters = this.stateService.filters()
    const columns = this.stateService.availableColumns()

    const columnIds = columns.map((c: DataTableColumn) => c.id)
    return filters
      .map((f: Filter) => {
        const filterColumn = this.getColumnForFilter(f, columns)
        if (!filterColumn) return undefined
        return {
          id: `${f.columnId}-${f.value}`,
          column: filterColumn.nameKey,
          value: f.value,
          valueColumnId: filterColumn.id,
        } satisfies FilterViewRowDetailData
      })
      .filter((v: FilterViewRowDetailData | undefined): v is FilterViewRowDetailData => v !== undefined)
      .slice()
      .sort(
        (a: FilterViewRowDetailData, b: FilterViewRowDetailData) =>
          columnIds.indexOf(a.valueColumnId) - columnIds.indexOf(b.valueColumnId)
      )
  })

  chipTemplates$: Observable<Record<string, TemplateRef<any> | null>> | undefined
  tableTemplates$: Observable<Record<string, TemplateRef<any> | null>> | undefined

  private readonly chipIdSuffix: Array<string> = ['IdFilterChip', 'IdTableFilterCell', 'IdTableCell']
  private readonly chipTemplateNames: Record<ColumnType, Array<string>> = {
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
  }
  private readonly chipTemplates: Record<string, Observable<TemplateRef<any> | null>> = {}

  private readonly tableIdSuffix: Array<string> = ['IdFilterViewCell', 'IdTableFilterCell', 'IdTableCell']
  private readonly tableTemplateNames: Record<ColumnType, Array<string>> = {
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
  }
  private readonly tableTemplates: Record<string, Observable<TemplateRef<any> | null>> = {}

  constructor() {
    // a replaced or gone panel is a template switch: onHide never fires, so reset the trigger state
    let shown: Popover | undefined
    effect(() => {
      const panel = this.panel()
      if (panel === shown) return
      shown = panel
      this.panelOpen.set(false)
    })
    effect(() => {
      for (const item of this.templates() ?? []) this.applyTemplate(item)
    })

    effect(() => {
      const cols = this.stateService.availableColumns()
      const columnFilterTableColumns = this.columnFilterTableColumns()

      const chipObs = cols.map((c) =>
        this.getTemplate(c, this.chipTemplateNames, this.chipTemplates, this.chipIdSuffix)
      )
      this.chipTemplates$ = chipObs.length
        ? combineLatest(chipObs).pipe(map((values) => Object.fromEntries(cols.map((c, i) => [c.id, values[i]]))))
        : undefined

      const tableTemplateColumns = cols.concat(columnFilterTableColumns)
      const tableObs = tableTemplateColumns.map((c) =>
        this.getTemplate(c, this.tableTemplateNames, this.tableTemplates, this.tableIdSuffix)
      )
      this.tableTemplates$ = tableObs.length
        ? combineLatest(tableObs).pipe(
            map((values) => Object.fromEntries(tableTemplateColumns.map((c, i) => [c.id, values[i]])))
          )
        : undefined
    })

    // The initial filters are not announced. Inside a data view the data component
    // announces the filtered result count instead of the filter count.
    let initialFilters = true
    effect(() => {
      const filters = this.stateService.filters()
      this.filtered.emit(filters)
      this.componentStateChanged.emit({ filters })
      if (!initialFilters && !this.parentService) {
        this.annouceFilterCount()
      }
      initialFilters = false
    })
  }

  private applyTemplate(item: PrimeTemplate) {
    this.templateSignals.get(item.getType())?.set(item.template)
  }

  getTemplate(
    column: DataTableColumn,
    templateNames: Record<ColumnType, Array<string>>,
    templates: Record<string, Observable<TemplateRef<any> | null>>,
    idSuffix: Array<string>
  ): Observable<TemplateRef<any> | null> {
    if (!templates[column.id]) {
      templates[column.id] = combineLatest([this.defaultTemplates$, this.templates$]).pipe(
        map(([dt, t]) => {
          const allTemplates = [...(dt ?? []), ...(t ?? [])]
          const columnTemplate = findTemplate(
            allTemplates,
            idSuffix.map((suffix) => column.id + suffix)
          )?.template
          if (columnTemplate) {
            return columnTemplate
          }
          return findTemplate(allTemplates, templateNames[column.columnType])?.template ?? null
        }),
        debounceTime(50)
      )
    }

    return templates[column.id]
  }

  onResetFilersClick() {
    this.stateService.filters.set([])
  }

  onChipRemove(filter: Filter) {
    const filters = this.stateService.filters().filter((f) => f.value !== filter.value)
    this.stateService.filters.set(filters)
  }

  onFilterDelete(row: Row) {
    const filters = this.stateService
      .filters()
      .filter((f) => !(f.columnId === row['valueColumnId'] && f.value === row['value']))
    this.stateService.filters.set(filters)
  }

  /** Opens the "Add Filter" dialog for the filterable columns; does nothing if there are none. */
  onAddFilter(columnId?: string, event?: Event) {
    const columns = this.filterableColumns()
    if (columns.length === 0) {
      return
    }

    const initiatorRef = (event?.currentTarget ?? undefined) as HTMLElement | undefined

    // PortalDialogService does not translate closeAriaLabel
    this.translateService
      .get('OCX_FILTER_VIEW.ADD_FILTER.DIALOG.ARIA_CLOSE_LABEL')
      .pipe(
        first(),
        mergeMap((closeAriaLabel) =>
          this.portalDialogService
            .openDialog<Filter[]>(
              'OCX_FILTER_VIEW.ADD_FILTER.DIALOG.TITLE',
              {
                type: AddFilterDialogComponent,
                inputs: {
                  columns,
                  data: this.stateService.data(),
                  existingFilters: this.stateService.filters(),
                  preselectColumnId: columnId,
                },
              },
              'OCX_FILTER_VIEW.ADD_FILTER.DIALOG.CONFIRM_BUTTON',
              'OCX_FILTER_VIEW.ADD_FILTER.DIALOG.CANCEL_BUTTON',
              {
                closeAriaLabel,
                width: 'min(350px, 90vw)',
                initiatorRef,
                onCloseFocus: 'initiator',
              }
            )
            .pipe(
              tap((state) => {
                // The result pre-selects existing values, so it is non-empty even when cancelled unchanged
                if (state?.button === 'primary' && state.result && state.result.length > 0) {
                  this.applyFilters(state.result)
                }
              })
            )
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe()
  }

  /** Replaces the existing filters of every column contained in `newFilters`. */
  applyFilters(newFilters: Filter[]) {
    const currentFilters = this.stateService.filters()
    const editedColumns = new Set(newFilters.map((f) => f.columnId))

    this.stateService.filters.set([...currentFilters.filter((f) => !editedColumns.has(f.columnId)), ...newFilters])
  }

  focusTrigger() {
    const trigger = this.trigger()
    const manageButton = this.manageButton()
    if (trigger?.id === 'ocxFilterViewShowMore') {
      trigger.focus()
      return
    }

    manageButton?.el.nativeElement.firstChild.focus()
  }

  showPanel(event: any) {
    this.trigger.set(event.srcElement)
    this.panel()?.toggle(event)
  }

  getColumnForFilter(filter: Filter, columns: DataTableColumn[]) {
    return columns.find((c) => c.id === filter.columnId)
  }

  getColumn(colId: string, columns: DataTableColumn[]) {
    return columns.find((c) => c.id === colId)
  }

  resolveFieldData(object: any, key: any) {
    return ObjectUtils.resolveFieldData(object, key)
  }

  /**
   * Returns the filter value formatted like the cell of its column for accessible names, following
   * the column type. Returns undefined when no plain-text name is available (an unknown column, a
   * translation key or relative date column, a non-primitive value); the template then falls back to
   * the value's translation key ({@link removeFilterValueKey}), to the column name, or to the generic
   * name, in that order.
   */
  removeFilterValue(row: Row): string | undefined {
    const column = this.getColumn(row['valueColumnId'] as string, this.stateService.availableColumns())
    if (!column || column.columnType === ColumnType.TRANSLATION_KEY || column.columnType === ColumnType.RELATIVE_DATE) {
      return undefined
    }
    return this.filterValueLabel(column, row['value'])
  }

  /**
   * Returns the translation key of the filter value for accessible names when the value itself has no
   * plain text: the raw translation key of a string value on a TRANSLATION_KEY column, or FILTER_YES /
   * FILTER_NO for an IS_NOT_EMPTY filter. The template resolves the key with the translate pipe, so
   * missing translations stay async-safe. Returns undefined for a value without any name (e.g. a
   * relative date column), so the accessible name falls back to the column name or the generic one.
   */
  removeFilterValueKey(row: Row): string | undefined {
    const column = this.getColumn(row['valueColumnId'] as string, this.stateService.availableColumns())
    if (!column) {
      return undefined
    }
    if (column.filterType === FilterType.IS_NOT_EMPTY) {
      return this.resolveFieldData(row, 'value') ? 'OCX_FILTER_VIEW.FILTER_YES' : 'OCX_FILTER_VIEW.FILTER_NO'
    }
    if (column.columnType === ColumnType.TRANSLATION_KEY && typeof row['value'] === 'string') {
      return row['value'] as string
    }
    return undefined
  }

  /** Formats one filter value like its column's cell, or undefined when it has no plain-text form. */
  private filterValueLabel(column: DataTableColumn, value: unknown): string | undefined {
    if (column.columnType === ColumnType.NUMBER) {
      return typeof value === 'number' ? (new DecimalPipe(this.locale).transform(value) as string) : undefined
    }
    if (column.columnType === ColumnType.DATE) {
      // formatDate throws for an unparsable value, which would break rendering of the whole filter popover
      if (typeof value !== 'string' && typeof value !== 'number') {
        return undefined
      }
      return Number.isNaN(new Date(value).getTime()) ? undefined : formatFilterValueLabel(column, value, this.locale)
    }
    return typeof value === 'string' ? value.trim() || undefined : undefined
  }

  getRowObjectFromFiterData(filter: Filter): Record<string, unknown> {
    return {
      [filter.columnId]: filter.value,
    }
  }

  getRowForValueColumn(row: Row): Row {
    return {
      id: row.id,
      [row['valueColumnId'] as string]: row['value'],
    }
  }

  private annouceFilterCount() {
    const currentCount = this.stateService.filters()?.length ?? 0

    const text$ =
      currentCount === 0
        ? this.translateService.get('OCX_FILTER_VIEW.NO_FILTERS')
        : this.translateService.get('OCX_FILTER_VIEW.SELECTED_FILTERS_COUNT', { results: currentCount })

    text$.pipe(first(), takeUntilDestroyed(this.destroyRef)).subscribe((translatedText: string) => {
      this.liveAnnouncer.announce(translatedText)
    })
  }
}
