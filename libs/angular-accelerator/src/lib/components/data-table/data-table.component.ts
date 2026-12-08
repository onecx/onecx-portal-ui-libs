import { formatDate } from '@angular/common'
import {
  Component,
  Injector,
  Input,
  LOCALE_ID,
  OnInit,
  Optional,
  Output,
  SkipSelf,
  TemplateRef,
  computed,
  contentChild,
  contentChildren,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChildren,
  ChangeDetectionStrategy,
} from '@angular/core'
import { computedPrevious } from 'ngxtension/computed-previous'
import { Router } from '@angular/router'
import { TranslateService } from '@ngx-translate/core'
import { isValidDate } from '@onecx/accelerator'
import { UserService } from '@onecx/angular-integration-interface'
import { PrimeTemplate, SelectItem } from '@openng/optimus-ui/api'
import { Menu } from '@openng/optimus-ui/menu'
import { MultiSelectItem } from '@openng/optimus-ui/multiselect'
import { Observable, combineLatest, debounceTime, filter, map, mergeMap, of, switchMap, tap } from 'rxjs'
import { ColumnType } from '../../model/column-type.model'
import { DataAction } from '../../model/data-action'
import { DataSortDirection } from '../../model/data-sort-direction'
import { DataTableColumn } from '../../model/data-table-column.model'
import { Filter, FilterType } from '../../model/filter.model'
import { ObjectUtils } from '../../utils/objectutils'
import { findTemplate } from '../../utils/template.utils'
import { PermissionInput } from '../../model/permission.model'
import { DataSortBase } from '../data-sort-base/data-sort-base'
import { HAS_PERMISSION_CHECKER } from '@onecx/angular-utils'
import { observableOutput } from '../../utils/observable-output.utils'
import { toObservable, toSignal } from '@angular/core/rxjs-interop'
import equal from 'fast-deep-equal'
import { handleAction, handleActionSync } from '../../utils/action-router.utils'
import {
  getLabelColumnIds,
  getRowLabel,
  isLabelField,
  warnOnActionsWithoutLabelKey,
} from '../../utils/row-action-label.utils'
import { DataViewStateService } from '../../services/data-view-state.service'
import { DisplayedResultsAnnouncer } from '../../services/results-announcement.service'
import { InteractiveExpandedRows } from '../../model/view-layout.model'
import { planRowGroups, RowGroupPlan } from '../../utils/row-grouping-planner'
import type { RowGroup } from '../../utils/row-grouping-planner'
import type { DataTableGroupCellContext, DataTableRowGroupingConfig } from '../../model/data-table-row-grouping.model'

export type Primitive = number | string | boolean | bigint | Date
export type Row = {
  id: string | number
  [columnId: string]: unknown
}

export enum TemplateType {
  CELL = 'CELL',
  FILTERCELL = 'FILTERCELL',
  HEADER = 'HEADER',
}

interface TemplatesData {
  templatesObservables: Record<string, Observable<TemplateRef<any> | null>>
  idSuffix: Array<string>
  templateNames: Record<ColumnType, Array<string>> | Array<string>
}

export type Sort = { sortColumn: string; sortDirection: DataSortDirection }

export interface DataTableComponentState {
  filters?: Filter[]
  sorting?: Sort
  selectedRows?: Row[]
  expandedRows?: Row[]
  activePage?: number
  pageSize?: number
}

const DEFAULT_ACTION_LABEL_KEY = 'OCX_DATA_TABLE.ACTIONS.DEFAULT'

@Component({
  standalone: false,
  selector: 'ocx-data-table',
  templateUrl: './data-table.component.html',
  styleUrls: ['./data-table.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [
    {
      provide: DataViewStateService,
      useFactory: (parentService: DataViewStateService | null) => parentService ?? new DataViewStateService(),
      deps: [[new Optional(), new SkipSelf(), DataViewStateService]],
    },
  ],
})
export class DataTableComponent extends DataSortBase implements OnInit {
  private readonly router = inject(Router)
  private readonly injector = inject(Injector)
  private readonly userService = inject(UserService)
  private readonly hasPermissionChecker = inject(HAS_PERMISSION_CHECKER, { optional: true })
  readonly stateService = inject(DataViewStateService)

  FilterType = FilterType
  TemplateType = TemplateType

  rows = model<Row[]>([])
  previousRows = computedPrevious(this.rows)

  @Input()
  set selectedRows(value: Row[]) {
    this.stateService.selectedRows.set(value)
  }

  selectedIds = signal<Array<string | number>>([])

  @Input()
  set filters(value: Filter[]) {
    this.stateService.filters.set(value)
  }
  previousFilters = computedPrevious(() => this.stateService.filters())

  @Input()
  set sortDirection(value: DataSortDirection) {
    this.stateService.sortDirection.set(value)
  }

  @Input()
  set sortColumn(value: string) {
    this.stateService.sortColumn.set(value)
  }

  columnTemplates$: Observable<Record<string, TemplateRef<any> | null>> | undefined
  columnFilterTemplates$: Observable<Record<string, TemplateRef<any> | null>> | undefined
  columnHeaderTemplates$: Observable<Record<string, TemplateRef<any> | null>> | undefined

  @Input()
  set columns(value: DataTableColumn[]) {
    this.stateService.columns.set(value)
  }

  clientSideFiltering = input(true)
  clientSideSorting = input(true)
  /**
   * Whether new rows are announced to screen readers. By default they are announced
   * unless a search header on the page announces the search results.
   * Filter and sort changes are always announced with the displayed row count.
   */
  announceResults = input<boolean>()
  private readonly resultsAnnouncer = new DisplayedResultsAnnouncer(this.announceResults, {
    results: 'OCX_DATA_TABLE.SEARCH_RESULTS_FOUND',
    noResults: 'OCX_DATA_TABLE.NO_SEARCH_RESULTS_FOUND',
  })
  sortStates = model<DataSortDirection[]>([DataSortDirection.ASCENDING, DataSortDirection.DESCENDING])

  pageSizes = model<number[]>([10, 25, 50])
  displayedPageSize = computed(() => {
    const pageSize = this.stateService.pageSize()
    const pageSizes = this.pageSizes()

    return pageSize ?? pageSizes.find((val): val is number => typeof val === 'number') ?? 50
  })

  @Input()
  set pageSize(value: number | undefined) {
    this.stateService.pageSize.set(value)
  }

  emptyResultsMessage = input<string | undefined>(undefined)
  name = model<string>('')
  deletePermission = input<PermissionInput>(undefined)
  viewPermission = input<PermissionInput>(undefined)
  editPermission = input<PermissionInput>(undefined)
  deleteActionVisibleField = input<string | undefined>(undefined)
  deleteActionEnabledField = input<string | undefined>(undefined)
  viewActionVisibleField = input<string | undefined>(undefined)
  viewActionEnabledField = input<string | undefined>(undefined)
  editActionVisibleField = input<string | undefined>(undefined)
  editActionEnabledField = input<string | undefined>(undefined)
  selectionEnabledField = input<string | undefined>(undefined)
  /**
   * Field of a row whose value is used to name the row in accessible names of row-level buttons (e.g. "Edit: Product A").
   * The field is only used when it holds plain text or a number: columns of type translation key,
   * date or relative date are skipped. If the field is not set, or is skipped, the value of the first
   * displayed column that has a value is used, falling back to the row id.
   *
   * The resolved label is not necessarily unique: rows that share a value in that column, and rows
   * whose only fallback is an id such as a UUID, still get identical or hard-to-use names like
   * "Edit: 3f2b1c04-...". Set `rowLabelField` to a field that distinguishes the rows, for example a
   * name or a code, when the default is not distinctive enough.
   */
  rowLabelField = input<string | undefined>(undefined)
  allowSelectAll = input<boolean>(true)
  paginator = input<boolean>(true)

  @Input()
  set page(value: number) {
    this.stateService.activePage.set(value)
  }

  tableStyle = input<{ [klass: string]: any } | undefined>(undefined)
  totalRecordsOnServer = input<number | undefined>(undefined)
  currentPageShowingKey = input<string>('OCX_DATA_TABLE.SHOWING')
  currentPageShowingWithTotalOnServerKey = input<string>('OCX_DATA_TABLE.SHOWING_WITH_TOTAL_ON_SERVER')
  params = computed(() => {
    const totalRecordsOnServer = this.totalRecordsOnServer()
    return {
      currentPage: '{currentPage}',
      totalPages: '{totalPages}',
      rows: '{rows}',
      first: '{first}',
      last: '{last}',
      totalRecords: '{totalRecords}',
      totalRecordsOnServer,
    }
  })

  captionTemplate = input<TemplateRef<any> | undefined>(undefined)
  stringCellTemplate = input<TemplateRef<any> | undefined>(undefined)
  stringCellChildTemplate = contentChild<TemplateRef<any>>('stringCell')
  stringCell = computed(() => {
    return this.stringCellTemplate() || this.stringCellChildTemplate()
  })

  numberCellTemplate = input<TemplateRef<any> | undefined>(undefined)
  numberCellChildTemplate = contentChild<TemplateRef<any>>('numberCell')
  numberCell = computed(() => {
    return this.numberCellTemplate() || this.numberCellChildTemplate()
  })

  dateCellTemplate = input<TemplateRef<any> | undefined>(undefined)
  dateCellChildTemplate = contentChild<TemplateRef<any>>('dateCell')
  dateCell = computed(() => {
    return this.dateCellTemplate() || this.dateCellChildTemplate()
  })

  relativeDateCellTemplate = input<TemplateRef<any> | undefined>(undefined)
  relativeDateCellChildTemplate = contentChild<TemplateRef<any>>('relativeDateCell')
  relativeDateCell = computed(() => {
    return this.relativeDateCellTemplate() || this.relativeDateCellChildTemplate()
  })

  cellTemplate = input<TemplateRef<any> | undefined>(undefined)
  cellChildTemplate = contentChild<TemplateRef<any>>('cell')
  cell = computed(() => {
    return this.cellTemplate() || this.cellChildTemplate()
  })

  groupCellTemplate = input<TemplateRef<any> | undefined>(undefined)
  groupCellChildTemplate = contentChild<TemplateRef<any>>('groupCell')
  groupCell = computed(() => {
    return this.groupCellTemplate() || this.groupCellChildTemplate()
  })

  translationKeyCellTemplate = input<TemplateRef<any> | undefined>(undefined)
  translationKeyCellChildTemplate = contentChild<TemplateRef<any>>('translationKeyCell')
  translationKeyCell = computed(() => {
    return this.translationKeyCellTemplate() || this.translationKeyCellChildTemplate()
  })

  stringFilterCellTemplate = input<TemplateRef<any> | undefined>(undefined)
  stringFilterCellChildTemplate = contentChild<TemplateRef<any>>('stringFilterCell')
  stringFilterCell = computed(() => {
    return this.stringFilterCellTemplate() || this.stringFilterCellChildTemplate()
  })

  numberFilterCellTemplate = input<TemplateRef<any> | undefined>(undefined)
  numberFilterCellChildTemplate = contentChild<TemplateRef<any>>('numberFilterCell')
  numberFilterCell = computed(() => {
    return this.numberFilterCellTemplate() || this.numberFilterCellChildTemplate()
  })

  dateFilterCellTemplate = input<TemplateRef<any> | undefined>(undefined)
  dateFilterCellChildTemplate = contentChild<TemplateRef<any>>('dateFilterCell')
  dateFilterCell = computed(() => {
    return this.dateFilterCellTemplate() || this.dateFilterCellChildTemplate()
  })

  relativeDateFilterCellTemplate = input<TemplateRef<any> | undefined>(undefined)
  relativeDateFilterCellChildTemplate = contentChild<TemplateRef<any>>('relativeDateFilterCell')
  relativeDateFilterCell = computed(() => {
    return this.relativeDateFilterCellTemplate() || this.relativeDateFilterCellChildTemplate()
  })

  filterCellTemplate = input<TemplateRef<any> | undefined>(undefined)
  filterCellChildTemplate = contentChild<TemplateRef<any>>('filterCell')
  filterCell = computed(() => {
    return this.filterCellTemplate() || this.filterCellChildTemplate()
  })

  translationKeyFilterCellTemplate = input<TemplateRef<any> | undefined>(undefined)
  translationKeyFilterCellChildTemplate = contentChild<TemplateRef<any>>('translationKeyFilterCell')
  translationKeyFilterCell = computed(() => {
    return this.translationKeyFilterCellTemplate() || this.translationKeyFilterCellChildTemplate()
  })

  columnHeaderTemplate = input<TemplateRef<any> | undefined>(undefined)
  columnHeaderChildTemplate = contentChild<TemplateRef<any>>('columnHeaderTemplate')
  columnHeader = computed(() => {
    return this.columnHeaderTemplate() || this.columnHeaderChildTemplate()
  })

  @Input()
  set additionalActions(value: DataAction[]) {
    warnOnActionsWithoutLabelKey(value)
    this.stateService.additionalActions.set(value)
  }

  @Input()
  set frozenActionColumn(value: boolean) {
    this.stateService.actionColumnConfigFrozen.set(value)
  }

  @Input()
  set actionColumnPosition(value: 'left' | 'right') {
    this.stateService.actionColumnConfigPosition.set(value)
  }

  @Input()
  set expandedRows(value: InteractiveExpandedRows) {
    this.stateService.expandedRows.set(value)
  }

  expandedRowIds = computed<(string | number)[]>(() =>
    (this.stateService.expandedRows() ?? [])
      .filter((row): row is Row | string | number => row !== null && row !== undefined)
      .map((row): string | number => (typeof row === 'object' ? row.id : row))
  )
  expandedRowKeys = computed<Record<string, boolean>>(() =>
    Object.fromEntries(this.expandedRowIds().map((id) => [id, true]))
  )

  /**
   * Accessible name of the table. Falls back to the translated default (`OCX_DATA_TABLE.TABLE_ARIA_LABEL`).
   */
  tableAriaLabel = input<string | undefined>(undefined)
  expandable = input<boolean>(false)
  frozenExpandColumn = input<boolean>(false)

  filtered = output<Filter[]>()
  sorted = output<Sort>()
  @Output() viewTableRow = observableOutput<Row>()
  @Output() editTableRow = observableOutput<Row>()
  @Output() deleteTableRow = observableOutput<Row>()
  @Output() selectionChanged = observableOutput<Row[]>()
  pageChanged = output<number>()
  pageSizeChanged = output<number>()
  componentStateChanged = output<DataTableComponentState>()
  @Output() rowExpanded = observableOutput<Row>()
  @Output() rowCollapsed = observableOutput<Row>()

  displayedRows$ = combineLatest([
    toObservable(this.rows),
    toObservable(this.stateService.filters),
    toObservable(this.stateService.sortColumn),
    toObservable(this.stateService.sortDirection),
    toObservable(this.stateService.columns),
    toObservable(this.clientSideFiltering),
    toObservable(this.clientSideSorting),
  ]).pipe(
    map(([rows, filters, sortColumn, sortDirection, columns, clientSideFiltering, clientSideSorting]) => {
      return { rows, filters, sortColumn, sortDirection, columns, clientSideFiltering, clientSideSorting }
    }),
    switchMap((params) =>
      this.translateItems(params.rows, params.columns, params.clientSideFiltering, params.clientSideSorting).pipe(
        map((translations) => ({ ...params, translations }))
      )
    ),
    map((params) => ({
      ...params,
      filteredRows: this.filterItems([params.rows, params.filters], params.clientSideFiltering),
    })),
    tap((params) => this.resultsAnnouncer.update({ ...params, items: params.rows }, params.filteredRows.length)),
    map((params) => ({
      ...params,
      rows: this.sortItems(
        [params.filteredRows, params.sortColumn, params.sortDirection, params.translations],
        params.columns,
        params.clientSideSorting
      ),
    })),
    map(({ rows }) => this.flattenItems(rows) as Row[])
  )

  rowGrouping = input<DataTableRowGroupingConfig | undefined>(undefined)

  private readonly displayedRowsSignal = toSignal(this.displayedRows$, {
    initialValue: [] as Array<Row>,
  })

  groupingColumn = computed(() => {
    const config = this.rowGrouping()
    if (!config) {
      return undefined
    }
    return this.stateService.columns().find((c) => c.id === config.columnId)
  })

  rowGroupPlan = computed<RowGroupPlan | null>(() => {
    const config = this.rowGrouping()
    if (!config || !this.groupingColumn()) {
      return null
    }
    const keyPath = config.groupKeyPath ?? config.columnId
    return planRowGroups(this.displayedRowsSignal(), keyPath)
  })

  readonly groupedRows = computed(() => this.rowGroupPlan()?.orderedRows ?? this.displayedRowsSignal())

  private readonly pageGroupHeaders = computed(() => {
    const headers = new Map<string | number, RowGroup>()
    const plan = this.rowGroupPlan()
    if (!plan || !this.paginator()) {
      return headers
    }

    const config = this.rowGrouping()!
    const keyPath = config.groupKeyPath ?? config.columnId
    const pageSize = this.displayedPageSize()
    const first = this.stateService.activePage() * pageSize
    const pageRows = this.groupedRows().slice(first, first + pageSize)
    const remainingGroups = new Map<unknown, RowGroup>(plan.groups.map((group) => [group.key, group]))

    for (const row of pageRows) {
      const key = row[keyPath]
      const group = remainingGroups.get(key)
      if (group) {
        headers.set(row.id, group)
        remainingGroups.delete(key)
      }
    }
    return headers
  })

  selectedFilteredRows = computed(() => {
    const selectionIds = this.selectedIds()
    const rows = this.rows()
    // Include page to force fresh array references on page navigation
    // to satisfy Optimus DataTable selection tracking, because it needs new object references to detect changes
    this.stateService.activePage()
    return selectionIds.map((rowId) => rows.find((r) => r.id === rowId)).filter((row): row is Row => row !== undefined)
  })

  currentFilterColumn = signal<DataTableColumn | null>(null)
  currentEqualFilterOptions$ = combineLatest([
    toObservable(this.rows),
    toObservable(this.currentFilterColumn),
    toObservable(this.stateService.filters),
    toObservable(this.stateService.columns),
  ]).pipe(
    filter(
      ([_, currentFilterColumn, __, ___]) =>
        !currentFilterColumn?.filterType || currentFilterColumn.filterType === FilterType.EQUALS
    ),
    mergeMap(([rows, currentFilterColumn, filters, columns]) => {
      if (!currentFilterColumn?.id) {
        return of({ options: [], column: undefined })
      }

      const currentFilters = filters
        .filter(
          (filter) =>
            filter.columnId === currentFilterColumn?.id &&
            (!currentFilterColumn.filterType || currentFilterColumn.filterType === FilterType.EQUALS)
        )
        .map((filter) => filter.value)

      const columnValues = rows
        .map((row) => row[currentFilterColumn?.id])
        .filter((value) => value !== null && value !== undefined && value !== '')

      if (currentFilterColumn.columnType === ColumnType.DATE) {
        const uniqueValues = [
          ...new Map(columnValues.map((value) => [new Date(value as any).getTime(), value])).values(),
        ]

        return of({
          options: uniqueValues.map(
            (value) =>
              ({
                label: value,
                value: value,
                toFilterBy: formatDate(new Date(value as any), currentFilterColumn.dateFormat ?? 'medium', this.locale),
              }) as SelectItem
          ),
          column: currentFilterColumn,
        })
      }

      const isTranslationKeyColumn =
        columns.find((c) => c.id === currentFilterColumn?.id)?.columnType === ColumnType.TRANSLATION_KEY
      // Also translate the values of filters the user has already selected, so they stay readable in the
      // dropdown even when they no longer appear in the current result set (e.g. the table is empty).
      const valuesToTranslate = [...new Set([...columnValues, ...currentFilters])]
      const translateObservable = isTranslationKeyColumn
        ? this.translateColumnValues(valuesToTranslate as string[])
        : of(Object.fromEntries(valuesToTranslate.map((cv) => [cv, cv])))
      // This creates dropown object with text as label and key as value sp when event is fired for filter change.
      // Key is being passed down and stored in local storage
      return translateObservable.pipe(
        map((translatedValues) => {
          // valuesToTranslate already contains the selected filters, so the single translated
          // map covers both the visible rows and any selected filter that has no matching row.
          return Object.entries(translatedValues).map(
            ([key, translatedValue]) =>
              ({
                label: translatedValue,
                value: key,
                toFilterBy: translatedValue,
              }) as SelectItem
          )
        }),
        map((options) => {
          return {
            options: options,
            column: currentFilterColumn,
          }
        })
      )
    })
  )

  currentEqualSelectedFilters = computed(() => {
    const filters = this.stateService.filters()
    const currentFilterColumn = this.currentFilterColumn()
    return filters
      .filter(
        (filter) =>
          filter.columnId === currentFilterColumn?.id &&
          (!currentFilterColumn.filterType || currentFilterColumn.filterType === FilterType.EQUALS)
      )
      .map((filter) => filter.value)
  })

  currentTruthySelectedFilters = computed(() => {
    const filters = this.stateService.filters()
    const currentFilterColumn = this.currentFilterColumn()
    return filters
      .filter(
        (filter) =>
          filter.columnId === currentFilterColumn?.id && currentFilterColumn.filterType === FilterType.IS_NOT_EMPTY
      )
      .map((filter) => filter.value)
  })

  filterAmounts = computed<Record<string, number>>(() => {
    const filters = this.stateService.filters()
    return filters
      .map((filter) => filter.columnId)
      .map((columnId) => ({ [columnId]: filters.filter((filter) => filter.columnId === columnId).length }))
      .reduce((acc, curr) => ({ ...acc, ...curr }), {})
  })

  overflowActions = computed(() => {
    return this.stateService.additionalActions().filter((action) => action.showAsOverflow)
  })
  overflowActions$ = toObservable(this.overflowActions)
  inlineActions = computed(() => {
    return this.stateService.additionalActions().filter((action) => !action.showAsOverflow)
  })
  currentMenuRow = signal<Row | null>(null)

  overflowMenuItems$ = combineLatest([toObservable(this.overflowActions), toObservable(this.currentMenuRow)]).pipe(
    switchMap(([actions, row]) =>
      this.filterActionsBasedOnPermissions(actions).pipe(
        map((permittedActions) => ({ actions: permittedActions, row: row }))
      )
    ),
    mergeMap(({ actions, row }) => {
      if (actions.length === 0) {
        return of([])
      }

      const labelKeyOf = (a: DataAction) => a.labelKey || DEFAULT_ACTION_LABEL_KEY
      return this.translateService.get([...actions.map(labelKeyOf)]).pipe(
        map((translations) => {
          return actions.map((a) => ({
            label: translations[labelKeyOf(a)],
            icon: a.icon,
            styleClass: (a.classes || []).join(' '),
            disabled: a.disabled || (!!a.actionEnabledField && !this.fieldIsTruthy(row, a.actionEnabledField)),
            visible: !a.actionVisibleField || this.fieldIsTruthy(row, a.actionVisibleField),
            routerLink: typeof a.routerLink === 'string' ? a.routerLink : undefined,
            command: typeof a.routerLink === 'string' ? undefined : this.createMenuItemCommand(a, row),
          }))
        })
      )
    })
  )

  templates = contentChildren<PrimeTemplate>(PrimeTemplate)
  templates$ = toObservable(this.templates)

  viewTemplates = viewChildren<PrimeTemplate>(PrimeTemplate)
  viewTemplates$ = toObservable(this.viewTemplates)

  parentTemplates = model<PrimeTemplate[] | null | undefined>(undefined)
  parentTemplates$ = toObservable(this.parentTemplates)

  expansionTemplate = computed<PrimeTemplate | undefined>(() => {
    const all = [...this.templates(), ...this.viewTemplates(), ...(this.parentTemplates() ?? [])].filter(
      (t, index, self) => self.findIndex((pt) => pt.getType() === t.getType()) === index
    )

    return all.find((t) => t.getType() === 'expansion')
  })

  get viewTableRowObserved(): boolean {
    const dv = this.injector.get('DataViewComponent', null)
    return dv?.viewItemObserved || dv?.viewItem.observed() || this.viewTableRow.observed()
  }
  get editTableRowObserved(): boolean {
    const dv = this.injector.get('DataViewComponent', null)
    return dv?.editItemObserved || dv?.editItem.observed() || this.editTableRow.observed()
  }
  get deleteTableRowObserved(): boolean {
    const dv = this.injector.get('DataViewComponent', null)
    return dv?.deleteItemObserved || dv?.deleteItem.observed() || this.deleteTableRow.observed()
  }
  get anyRowActionObserved(): boolean {
    return this.viewTableRowObserved || this.editTableRowObserved || this.deleteTableRowObserved
  }

  get actionColumnVisible(): boolean {
    return this.anyRowActionObserved || this.stateService.additionalActions().length > 0
  }

  getRowColspan(hasExpansionTemplate: boolean): number {
    return (
      this.stateService.columns().length +
      (this.selectionChangedObserved ? 1 : 0) +
      (this.expandable() && hasExpansionTemplate ? 1 : 0) +
      (this.actionColumnVisible ? 1 : 0)
    )
  }

  getGroupColspan(): number {
    return this.getRowColspan(!!this.expansionTemplate())
  }

  isRowGroupStart(row: Row): boolean {
    const plan = this.rowGroupPlan()
    return !!plan && (plan.groupStartIds.has(row.id) || this.pageGroupHeaders().has(row.id))
  }

  getGroupForRow(row: Row): RowGroup | undefined {
    const plan = this.rowGroupPlan()
    if (!plan) {
      return undefined
    }
    return plan.groupsByFirstRowId.get(row.id) ?? this.pageGroupHeaders().get(row.id)
  }

  getGroupContext(row: Row): DataTableGroupCellContext | undefined {
    const group = this.getGroupForRow(row)
    const column = this.groupingColumn()
    if (!group || !column) {
      return undefined
    }
    return {
      groupKey: group.key,
      label: group.label,
      memberCount: group.memberCount,
      rowObject: group.firstRow,
      column,
    }
  }

  get selectionChangedObserved(): boolean {
    const dv = this.injector.get('DataViewComponent', null)
    return dv?.selectionChangedObserved || dv?.selectionChanged.observed() || this.selectionChanged.observed()
  }

  constructor() {
    const locale = inject(LOCALE_ID)
    const translateService = inject(TranslateService)

    super(locale, translateService)

    effect(() => {
      const rows = this.rows()

      // Not track previousRows change to avoid the trigger
      untracked(() => {
        const previousRows = this.previousRows()
        if (previousRows.length && rows.length < previousRows.length) {
          this.stateService.activePage.set(0)
        }
      })
    })

    effect(() => {
      const filters = this.stateService.filters()
      // Not track previousFilters change to avoid the trigger
      untracked(() => {
        const previousFilters = this.previousFilters()
        if (previousFilters.length && !equal(filters, previousFilters)) {
          this.stateService.activePage.set(0)
        }
      })
      this.filtered.emit(filters)
    })

    effect(() => {
      const columns = this.stateService.columns()
      const obs = columns.map((c) => this.getTemplate(c, TemplateType.CELL))
      const filterObs = columns.map((c) => this.getTemplate(c, TemplateType.FILTERCELL))
      const headerObs = columns.map((c) => this.getTemplate(c, TemplateType.HEADER))
      this.columnTemplates$ = combineLatest(obs).pipe(
        map((values) => Object.fromEntries(columns.map((c, i) => [c.id, values[i]]))),
        debounceTime(50)
      )
      this.columnFilterTemplates$ = combineLatest(filterObs).pipe(
        map((values) => Object.fromEntries(columns.map((c, i) => [c.id, values[i]])))
      )
      this.columnHeaderTemplates$ = combineLatest(headerObs).pipe(
        map((values) => Object.fromEntries(columns.map((c, i) => [c.id, values[i]])))
      )
    })

    effect(() => {
      const selectedRows = this.stateService.selectedRows()
      const selectedIds = selectedRows.map((row) => {
        if (typeof row === 'object') {
          return row.id
        }
        return row
      })
      this.selectedIds.set(selectedIds)
    })

    effect(() => {
      this.emitComponentStateChanged()
    })

    effect(() => {
      this.sorted.emit({ sortColumn: this.stateService.sortColumn(), sortDirection: this.stateService.sortDirection() })
    })

    effect(() => {
      this.emitSelectionChanged()
    })

    effect(() => {
      this.pageChanged.emit(this.stateService.activePage())
    })

    effect(() => {
      const pageSize = this.stateService.pageSize()
      if (pageSize === undefined) {
        return
      }
      this.pageSizeChanged.emit(pageSize)
    })

    this.rowSelectable = this.rowSelectable.bind(this)
  }

  ngOnInit(): void {
    this.name.set(this.name() || this.router.url.replace(/[^A-Za-z0-9]/g, '_'))
  }

  translateColumnValues(columnValues: string[]): Observable<any> {
    return columnValues.length ? this.translateService.get(columnValues as string[]) : of({})
  }

  emitComponentStateChanged() {
    this.componentStateChanged.emit({
      filters: this.stateService.filters(),
      sorting: {
        sortColumn: this.stateService.sortColumn(),
        sortDirection: this.stateService.sortDirection(),
      },
      pageSize: this.displayedPageSize(),
      activePage: this.stateService.activePage(),
      selectedRows: this.rows().filter((row) => this.selectedIds().includes(row.id)),
      expandedRows: this.rows().filter((row) => this.expandedRowIds().includes(row.id)),
    })
  }

  emitSelectionChanged() {
    this.selectionChanged.emit(this.rows().filter((row) => this.selectedIds().includes(row.id)))
  }

  onRowExpand(event: any) {
    if (!this.expandedRowIds().includes(event.data.id)) {
      this.stateService.expandedRows.update((rows) => [...(rows ?? []), event.data] as Row[])
    }
    this.rowExpanded.emit(event.data)
  }

  onRowCollapse(event: any) {
    this.stateService.expandedRows.update(
      (rows) =>
        (rows ?? []).filter((r) => (typeof r === 'object' ? (r as Row).id !== event.data.id : r !== event.data.id)) as
          Row[] | string[] | number[]
    )
    this.rowCollapsed.emit(event.data)
  }

  isRowExpanded(row: Row): boolean {
    return this.expandedRowIds().includes(row.id)
  }

  toggleRowExpansion(row: Row) {
    if (this.isRowExpanded(row)) {
      this.onRowCollapse({ data: row })
    } else {
      this.onRowExpand({ data: row })
    }
  }

  onSortColumnClick(sortColumn: string) {
    const newSortDirection = this.columnNextSortDirection(sortColumn)

    this.stateService.sortColumn.set(sortColumn)
    this.stateService.sortDirection.set(newSortDirection)
  }

  columnAriaSort(column: DataTableColumn): 'ascending' | 'descending' | null {
    if (!column.sortable || column.id !== this.stateService.sortColumn()) return null
    switch (this.stateService.sortDirection()) {
      case DataSortDirection.ASCENDING:
        return 'ascending'
      case DataSortDirection.DESCENDING:
        return 'descending'
      default:
        return null
    }
  }

  columnNextSortDirection(sortColumn: string) {
    const sortStates = this.sortStates()
    return sortColumn === this.stateService.sortColumn()
      ? sortStates[(sortStates.indexOf(this.stateService.sortDirection()) + 1) % sortStates.length]
      : sortStates[0]
  }

  onDeleteRow(selectedTableRow: Row) {
    this.deleteTableRow.emit(selectedTableRow)
  }

  onViewRow(selectedTableRow: Row) {
    this.viewTableRow.emit(selectedTableRow)
  }

  onEditRow(selectedTableRow: Row) {
    this.editTableRow.emit(selectedTableRow)
  }

  onFilterChosen(column: DataTableColumn) {
    this.currentFilterColumn.set(column)
  }

  onMultiselectFilterChange(column: DataTableColumn, event: any) {
    const filters = this.stateService
      .filters()
      .filter((filter) => filter.columnId !== column.id)
      .concat(
        event.value.map((value: Primitive) => ({
          columnId: column.id,
          value,
          filterType: column.filterType,
        }))
      )
    if (this.clientSideFiltering()) {
      this.stateService.filters.set(filters)
    }
  }

  sortIconTitle(sortColumn: string) {
    return this.sortDirectionToTitle(this.columnNextSortDirection(sortColumn))
  }

  sortDirectionToTitle(sortDirection: DataSortDirection) {
    switch (sortDirection) {
      case DataSortDirection.ASCENDING:
        return 'OCX_DATA_TABLE.TOGGLE_BUTTON.ASCENDING_TITLE'
      case DataSortDirection.DESCENDING:
        return 'OCX_DATA_TABLE.TOGGLE_BUTTON.DESCENDING_TITLE'
      default:
        return 'OCX_DATA_TABLE.TOGGLE_BUTTON.DEFAULT_TITLE'
    }
  }

  isRowSelectionDisabled(rowObject: Row) {
    return !!this.selectionEnabledField() && !this.fieldIsTruthy(rowObject, this.selectionEnabledField())
  }

  rowSelectable(event: any) {
    return !this.isRowSelectionDisabled(event.data)
  }

  onSelectionChange(selection: Row[]) {
    let newSelectionIds = selection.map((row) => row.id)
    const rows = this.rows()

    if (this.selectionEnabledField()) {
      const disabledRowIds = rows
        .filter((r) => !this.fieldIsTruthy(r, this.selectionEnabledField()))
        .map((row) => row.id)
      if (disabledRowIds.length > 0) {
        newSelectionIds = this.mergeWithDisabledKeys(newSelectionIds, disabledRowIds)
      }
    }

    this.selectedIds.set(newSelectionIds)
  }

  mergeWithDisabledKeys(newSelectionIds: (string | number)[], disabledRowIds: (string | number)[]) {
    const previousSelectionIds = this.selectedIds()
    const previouslySelectedAndDisabled = previousSelectionIds.filter((id) => disabledRowIds.includes(id))
    const disabledAndPreviouslyDeselected = disabledRowIds.filter((id) => !previousSelectionIds.includes(id))
    const updatedSelection = [...newSelectionIds]

    previouslySelectedAndDisabled.forEach((id) => {
      if (!updatedSelection.includes(id)) {
        updatedSelection.push(id)
      }
    })

    disabledAndPreviouslyDeselected.forEach((id) => {
      const index = updatedSelection.indexOf(id)
      if (index > -1) {
        updatedSelection.splice(index, 1)
      }
    })

    return updatedSelection
  }

  isSelected(row: Row) {
    return this.selectedIds().includes(row.id)
  }

  onPageChange(event: any) {
    const page = event.first / event.rows
    this.page = page
    this.pageSize = event.rows
  }

  fieldIsTruthy(object: any, key: any) {
    return !!ObjectUtils.resolveFieldData(object, key)
  }

  toggleOverflowMenu(event: MouseEvent, menu: Menu, row: Row) {
    this.currentMenuRow.set(row)
    menu.toggle(event)
  }

  hasVisibleOverflowMenuItems(row: any) {
    return this.overflowActions$.pipe(
      switchMap((actions) => this.filterActionsBasedOnPermissions(actions)),
      map((actions) => actions.some((a) => !a.actionVisibleField || this.fieldIsTruthy(row, a.actionVisibleField)))
    )
  }

  isDate(value: Date | string | number) {
    if (value instanceof Date) {
      return true
    }
    const d = new Date(value)
    return isValidDate(d)
  }

  private readonly headerTemplatesData: TemplatesData = {
    templatesObservables: {},
    idSuffix: ['IdTableHeader', 'IdHeader'],
    templateNames: ['columnHeader'],
  }

  private readonly cellTemplatesData: TemplatesData = {
    templatesObservables: {},
    idSuffix: ['IdTableCell', 'IdCell'],
    templateNames: {
      [ColumnType.DATE]: ['dateCell', 'dateTableCell', 'defaultDateCell'],
      [ColumnType.NUMBER]: ['numberCell', 'numberTableCell', 'defaultNumberCell'],
      [ColumnType.RELATIVE_DATE]: ['relativeDateCell', 'relativeDateTableCell', 'defaultRelativeDateCell'],
      [ColumnType.TRANSLATION_KEY]: ['translationKeyCell', 'translationKeyTableCell', 'defaultTranslationKeyCell'],
      [ColumnType.STRING]: ['stringCell', 'stringTableCell', 'defaultStringCell'],
    },
  }

  private readonly filterTemplatesData: TemplatesData = {
    templatesObservables: {},
    idSuffix: ['IdTableFilterCell', 'IdFilterCell', 'IdTableCell', 'IdCell'],
    templateNames: {
      [ColumnType.DATE]: ['dateFilterCell', 'dateTableFilterCell', 'dateCell', 'dateTableCell', 'defaultDateCell'],
      [ColumnType.NUMBER]: [
        'numberFilterCell',
        'numberTableFilterCell',
        'numberCell',
        'numberTableCell',
        'defaultNumberCell',
      ],
      [ColumnType.RELATIVE_DATE]: [
        'relativeDateFilterCell',
        'relativeDateTableFilterCell',
        'relativeDateCell',
        'relativeDateTableCell',
        'defaultRelativeDateCell',
      ],
      [ColumnType.TRANSLATION_KEY]: [
        'translationKeyFilterCell',
        'translationKeyTableFilterCell',
        'defaultTranslationKeyCell',
        'translationKeyCell',
        'translationKeyTableCell',
      ],
      [ColumnType.STRING]: [
        'stringFilterCell',
        'stringTableFilterCell',
        'stringCell',
        'stringTableCell',
        'defaultStringCell',
      ],
    },
  }

  private readonly templatesDataMap: Record<TemplateType, TemplatesData> = {
    [TemplateType.CELL]: this.cellTemplatesData,
    [TemplateType.FILTERCELL]: this.filterTemplatesData,
    [TemplateType.HEADER]: this.headerTemplatesData,
  }

  getColumnTypeTemplate(templates: PrimeTemplate[], columnType: ColumnType, templateType: TemplateType) {
    switch (templateType) {
      case TemplateType.HEADER:
        return (
          this.columnHeader() ??
          findTemplate(templates, this.templatesDataMap[templateType].templateNames as string[])?.template ??
          null
        )
      case TemplateType.CELL:
        return this.getCellTypeTemplate(templates, columnType)
      case TemplateType.FILTERCELL:
        return this.getFilterCellTypeTemplate(templates, columnType)
    }
  }

  private getCellTypeTemplate(templates: PrimeTemplate[], columnType: ColumnType): TemplateRef<any> | null {
    let template: TemplateRef<any> | undefined

    switch (columnType) {
      case ColumnType.DATE:
        template = this.dateCell()
        break
      case ColumnType.NUMBER:
        template = this.numberCell()
        break
      case ColumnType.RELATIVE_DATE:
        template = this.relativeDateCell()
        break
      case ColumnType.TRANSLATION_KEY:
        template = this.translationKeyCell()
        break
      default:
        template = this.stringCell()
    }

    const templateNames = this.templatesDataMap[TemplateType.CELL].templateNames as Record<ColumnType, string[]>
    return template ?? findTemplate(templates, templateNames[columnType])?.template ?? null
  }

  private getFilterCellTypeTemplate(templates: PrimeTemplate[], columnType: ColumnType): TemplateRef<any> | null {
    let template: TemplateRef<any> | undefined

    switch (columnType) {
      case ColumnType.DATE:
        template = this.dateFilterCell()
        break
      case ColumnType.NUMBER:
        template = this.numberFilterCell()
        break
      case ColumnType.RELATIVE_DATE:
        template = this.relativeDateFilterCell()
        break
      case ColumnType.TRANSLATION_KEY:
        template = this.translationKeyFilterCell()
        break
      default:
        template = this.stringFilterCell()
    }

    const templateNames = this.templatesDataMap[TemplateType.FILTERCELL].templateNames as Record<ColumnType, string[]>
    return template ?? findTemplate(templates, templateNames[columnType])?.template ?? null
  }

  getTemplate(column: DataTableColumn, templateType: TemplateType): Observable<TemplateRef<any> | null> {
    const templatesData = this.templatesDataMap[templateType]

    if (!templatesData.templatesObservables[column.id]) {
      templatesData.templatesObservables[column.id] = combineLatest([
        this.templates$,
        this.viewTemplates$,
        this.parentTemplates$,
      ]).pipe(
        map(([t, vt, pt]) => {
          const templates = [...(t ?? []), ...(vt ?? []), ...(pt ?? [])]
          const columnTemplate = findTemplate(
            templates,
            templatesData.idSuffix.map((suffix) => column.id + suffix)
          )?.template
          if (columnTemplate) {
            return columnTemplate
          }
          return this.getColumnTypeTemplate(templates, column.columnType, templateType)
        })
      )
    }
    return templatesData.templatesObservables[column.id]
  }

  resolveFieldData(object: any, key: any) {
    return ObjectUtils.resolveFieldData(object, key)
  }

  getRowObjectFromMultiselectItem(value: MultiSelectItem, column: DataTableColumn): Record<string, string | undefined> {
    return {
      [column.id]: value.label,
    }
  }

  rowTrackByFunction = (index: number, item: any) => {
    return item.id
  }

  private filterActionsBasedOnPermissions(actions: DataAction[]): Observable<DataAction[]> {
    const getPermissions =
      this.hasPermissionChecker?.getPermissions?.bind(this.hasPermissionChecker) ||
      this.userService.getPermissions.bind(this.userService)

    return getPermissions().pipe(
      map((permissions) => {
        return actions.filter((action) => {
          const actionPermissions = Array.isArray(action.permission) ? action.permission : [action.permission]
          return actionPermissions.every((p) => permissions.includes(p))
        })
      })
    )
  }

  async onActionClick(action: DataAction, rowObject: any): Promise<void> {
    await handleAction(this.router, action, rowObject)
  }

  private createMenuItemCommand(action: DataAction, row: any): () => void {
    return () => handleActionSync(this.router, action, row)
  }

  private readonly rowLabelFields = computed(() => {
    const columns = this.stateService.columns()
    return [
      isLabelField(this.rowLabelField(), columns) ? this.rowLabelField() : undefined,
      ...getLabelColumnIds(columns),
    ]
  })

  /**
   * Accessible name of the row, built from the first candidate field that yields a value.
   *
   * @param rowObject the row to name
   * @returns the row label or an empty string when no candidate could be resolved
   */
  rowLabel(rowObject: any): string {
    return getRowLabel(rowObject, this.rowLabelFields())
  }

  /**
   * Accessible name of a row-level button: the translated action name qualified with the row label
   * while a row label exists, the plain action name otherwise.
   *
   * @param actionKey the translation key of the action, e.g. `OCX_DATA_TABLE.ACTIONS.EDIT`
   * @param rowObject the row the button acts on
   * @param label the already resolved row label, so templates can resolve it once per row
   * @returns the accessible name of the button
   */
  rowActionName(actionKey: string, rowObject: any, label = this.rowLabel(rowObject)): string {
    const action = this.translate(actionKey)
    return label ? this.translate('OCX_DATA_TABLE.ROW_ACTION_ARIA_LABEL', { action, row: label }) : action
  }

  /**
   * Accessible name of the row expansion toggle: the row-label name ("Toggle row details: Product A")
   * when a row label exists, otherwise the plain "Toggle row details" label without row context.
   * The expansion state itself is conveyed by the `aria-expanded` attribute of the toggle.
   *
   * @param rowObject the row whose details are expanded
   * @param label the already resolved row label, so templates can resolve it once per row
   * @returns the accessible name of the expansion toggle
   */
  expandToggleName(rowObject: any, label = this.rowLabel(rowObject)): string {
    const stateKey = this.isRowExpanded(rowObject) ? 'OCX_DATA_TABLE.EXPANDED_ROW' : 'OCX_DATA_TABLE.COLLAPSED_ROW'
    return label ? this.translate('OCX_DATA_TABLE.EXPAND_ROW_ARIA_LABEL', { row: label }) : this.translate(stateKey)
  }

  private translate(key: string, interpolateParams?: Record<string, unknown>): string {
    const parsed = this.translateService.getParsedResult(key, interpolateParams)
    return typeof parsed === 'string' ? parsed : key
  }

  getRowSummary(rowObject: any): string {
    let summary = ''
    const columns = Object.entries(rowObject)
    columns.forEach(([key, value], index) => {
      summary += `${key}: ${value}${index < columns.length - 1 ? ',' : ''}`
    })

    return summary.trim()
  }
}
