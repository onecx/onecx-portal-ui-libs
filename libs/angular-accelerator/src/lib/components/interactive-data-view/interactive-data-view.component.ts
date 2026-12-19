import { injectInstanceIdSuffix } from '../../utils/instance-id.utils'
import {
  Component,
  DestroyRef,
  EventEmitter,
  Input,
  OnInit,
  Optional,
  Output,
  Signal,
  SkipSelf,
  TemplateRef,
  computed,
  contentChild,
  contentChildren,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
  ChangeDetectionStrategy,
} from '@angular/core'
import { SlotService } from '@onecx/angular-remote-components'
import { PrimeTemplate } from '@openng/optimus-ui/api'
import { Observable, startWith } from 'rxjs'
import { DataAction } from '../../model/data-action'
import { DataSortDirection } from '../../model/data-sort-direction'
import { DataTableColumn } from '../../model/data-table-column.model'
import { DataTableRowGroupingConfig } from '../../model/data-table-row-grouping.model'
import { Filter } from '../../model/filter.model'
import { limit } from '../../utils/filter.utils'
import {
  ColumnGroupSelectionComponentState,
  GroupSelectionChangedEvent,
} from '../column-group-selection/column-group-selection.component'
import {
  ActionColumnChangedEvent,
  ColumnSelectionChangedEvent,
  CustomGroupColumnSelectorComponentState,
} from '../custom-group-column-selector/custom-group-column-selector.component'
import { DataLayoutSelectionComponentState } from '../data-layout-selection/data-layout-selection.component'
import { DataListGridSortingComponentState } from '../data-list-grid-sorting/data-list-grid-sorting.component'
import { Row, Sort } from '../data-table/data-table.component'
import { DataViewComponent, DataViewComponentState } from '../data-view/data-view.component'
import { FilterViewComponentState, FilterViewDisplayMode } from '../filter-view/filter-view.component'
import { ObservableOutputEmitterRef, observableOutput } from '../../utils/observable-output.utils'
import { toSignal } from '@angular/core/rxjs-interop'
import { PermissionInput } from '../../model/permission.model'
import { InteractiveExpandedRows, ViewLayout } from '../../model/view-layout.model'
import { DataViewStateService } from '../../services/data-view-state.service'
import { RowListGridData } from '../../model/row-list-grid-data.model'
import { createLogger } from '../../utils/logger.utils'

export type InteractiveDataViewComponentState = ColumnGroupSelectionComponentState &
  CustomGroupColumnSelectorComponentState &
  DataLayoutSelectionComponentState &
  DataListGridSortingComponentState &
  DataViewComponentState &
  FilterViewComponentState

export interface ColumnGroupData {
  activeColumns: DataTableColumn[]
  groupKey: string
}
@Component({
  standalone: false,
  selector: 'ocx-interactive-data-view',
  templateUrl: './interactive-data-view.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [
    {
      provide: DataViewStateService,
      useFactory: (parentService: DataViewStateService | null) => parentService ?? new DataViewStateService(),
      deps: [[new Optional(), new SkipSelf(), DataViewStateService]],
    },
    { provide: 'InteractiveDataViewComponent', useExisting: InteractiveDataViewComponent },
  ],
})
export class InteractiveDataViewComponent implements OnInit {
  /** Keeps the element ids unique per instance; empty for the first instance, see {@link injectInstanceIdSuffix}. */
  readonly idSuffix = injectInstanceIdSuffix('ocx-interactive-data-view')
  private readonly slotService = inject(SlotService)
  private readonly destroyRef = inject(DestroyRef)
  readonly stateService = inject(DataViewStateService)

  dataViewComponent = viewChild(DataViewComponent)

  searchConfigPermission = input<PermissionInput>(undefined)
  deletePermission = input<PermissionInput>(undefined)
  editPermission = input<PermissionInput>(undefined)
  viewPermission = input<PermissionInput>(undefined)
  deleteActionVisibleField = input<string | undefined>(undefined)
  deleteActionEnabledField = input<string | undefined>(undefined)
  viewActionVisibleField = input<string | undefined>(undefined)
  viewActionEnabledField = input<string | undefined>(undefined)
  editActionVisibleField = input<string | undefined>(undefined)
  editActionEnabledField = input<string | undefined>(undefined)
  tableSelectionEnabledField = input<string | undefined>(undefined)
  tableAllowSelectAll = input<boolean>(true)
  name = input<string>('Data')
  /** Field used to name a row/item in accessible names of its buttons (e.g. "Edit: Product A"). */
  rowLabelField = input<string | undefined>(undefined)
  titleLineId = input<string | undefined>(undefined)
  /** Heading level (1-6) of the item titles. Defaults to 2. */
  itemTitleHeadingLevel = input<number>(2)
  subtitleLineIds = input<string[] | undefined>(undefined)
  supportedViewLayouts = input<ViewLayout[]>(['grid', 'list', 'table'])
  draggableColumnGroupSelectorDialog = input<boolean>(true)

  /**
   * Controls whether the hosted column selection dialog can be resized by the user.
   * Independent of {@link draggableColumnGroupSelectorDialog}.
   */
  resizableColumnGroupSelectorDialog = input<boolean>(true)

  /**
   * When enabled, the hosted column selector keeps the active columns in the main column order
   * after a transfer instead of appending to the target.
   */
  restoreColumnGroupSelectorOrder = input<boolean>(false)

  @Input()
  set columns(value: DataTableColumn[]) {
    this.stateService.availableColumns.set(value)
  }

  emptyResultsMessage = input<string | undefined>(undefined)
  clientSideSorting = input<boolean>(true)
  clientSideFiltering = input<boolean>(true)
  /**
   * Whether new data is announced to screen readers by the data table or list grid. By default it is
   * announced unless a search header on the page announces the search results.
   */
  announceResults = input<boolean>()
  fallbackImage = input<string>('placeholder.png')

  @Input()
  set filters(value: Filter[]) {
    this.stateService.filters.set(value)
  }

  @Input()
  set sortField(value: string) {
    this.stateService.sortColumn.set(value)
  }

  @Input()
  set sortDirection(value: DataSortDirection) {
    this.stateService.sortDirection.set(value)
  }

  sortStates = input<DataSortDirection[]>([
    DataSortDirection.ASCENDING,
    DataSortDirection.DESCENDING,
    DataSortDirection.NONE,
  ])
  pageSizes = input<number[]>([10, 25, 50])
  @Input()
  set page(value: number) {
    this.stateService.activePage.set(value)
  }

  @Input()
  set pageSize(value: number) {
    this.stateService.pageSize.set(value)
  }

  totalRecordsOnServer = input<number | undefined>(undefined)

  @Input()
  set layout(value: ViewLayout) {
    this.stateService.layout.set(value)
  }

  defaultGroupKey = input<string>('')
  customGroupKey = input<string>('OCX_INTERACTIVE_DATA_VIEW.CUSTOM_GROUP')
  groupSelectionNoGroupSelectedKey = input<string>('OCX_INTERACTIVE_DATA_VIEW.NO_GROUP_SELECTED')
  currentPageShowingKey = input<string>('OCX_DATA_TABLE.SHOWING')
  currentPageShowingWithTotalOnServerKey = input<string>('OCX_DATA_TABLE.SHOWING_WITH_TOTAL_ON_SERVER')

  @Input()
  set additionalActions(value: DataAction[]) {
    this.stateService.additionalActions.set(value)
  }

  @Input()
  set listGridPaginator(value: boolean) {
    this.stateService.listGridPaginator.set(value)
  }

  @Input()
  set tablePaginator(value: boolean) {
    this.stateService.tablePaginator.set(value)
  }

  @Input()
  set paginator(value: boolean) {
    this.stateService.listGridPaginator.set(value)
    this.stateService.tablePaginator.set(value)
  }

  disableFilterView = input<boolean>(true)
  filterViewDisplayMode = input<FilterViewDisplayMode>('button')
  filterViewChipStyleClass = input<string>('')
  filterViewTableStyle = input<{ [klass: string]: any }>({ 'max-height': '50vh' })
  filterViewPanelStyle = input<{ [klass: string]: any }>({ 'max-width': '90%' })
  selectDisplayedChips = input<(filters: Filter[], columns: DataTableColumn[]) => Filter[]>((filters) =>
    limit(filters, 3, { reverse: true })
  )

  @Input()
  set selectedRows(value: Row[]) {
    this.stateService.selectedRows.set(value)
  }

  // `displayedColumnKeys` is a writable model, but `linkedSignal(input(...))` trips NG8110
  // (`input()` may only be a direct member initializer), so the input lives in its own member and is
  // aliased to `displayedColumnKeys` so external `setInput('displayedColumnKeys')` targets it.
  // eslint-disable-next-line @angular-eslint/no-input-rename
  readonly displayedColumnKeysInput = input<string[]>([], { alias: 'displayedColumnKeys' })
  displayedColumnKeys = linkedSignal(this.displayedColumnKeysInput)
  displayedColumns = computed(() => {
    const columnKeys = this.displayedColumnKeys()
    return columnKeys
      .map((key) => this.stateService.availableColumns().find((col) => col.id === key))
      .filter(Boolean) as DataTableColumn[]
  })

  /** Displayed columns of the active column group; all available columns if no group is configured. */
  readonly activeOrAllColumns = computed<DataTableColumn[]>(() => {
    const activeGroupKey = this.stateService.activeColumnGroupKey() ?? this.defaultGroupKey()
    const activeColumns = this.displayedColumns()
    return activeGroupKey ? activeColumns : this.stateService.availableColumns()
  })

  // Track whether displayed columns have ever been non-empty (to suppress warning on initial empty state)
  private readonly _hasHadColumns = signal<boolean>(false)

  @Input()
  set frozenActionColumn(value: boolean) {
    this.stateService.actionColumnConfigFrozen.set(value)
  }

  @Input()
  set actionColumnPosition(value: 'left' | 'right') {
    this.stateService.actionColumnConfigPosition.set(value)
  }

  headerStyleClass = input<string | undefined>(undefined)
  contentStyleClass = input<string | undefined>(undefined)
  /**
   * Accessible name of the table. Falls back to the translated default (`OCX_DATA_TABLE.TABLE_ARIA_LABEL`).
   */
  tableAriaLabel = input<string | undefined>(undefined)
  expandable = input<boolean>(false)
  frozenExpandColumn = input<boolean>(false)

  @Input()
  set expandedRows(value: InteractiveExpandedRows) {
    this.stateService.expandedRows.set(value)
  }

  childTableCell = contentChild<TemplateRef<any> | undefined>('tableCell')
  optimusTableCell = computed(() => {
    const templates = this.templates()
    const tableCellTemplate = templates.find((t) => t.getType() === 'tableCell')
    return tableCellTemplate?.template ?? undefined
  })
  _tableCell = computed(() => {
    const optimusTableCell = this.optimusTableCell()
    const childTableCell = this.childTableCell()
    return optimusTableCell ?? childTableCell ?? undefined
  })

  childDateTableCell = contentChild<TemplateRef<any> | undefined>('dateTableCell')
  optimusDateTableCell = computed(() => {
    const templates = this.templates()
    const dateTableCellTemplate = templates.find((t) => t.getType() === 'dateTableCell')
    return dateTableCellTemplate?.template ?? undefined
  })
  _dateTableCell = computed(() => {
    const optimusDateTableCell = this.optimusDateTableCell()
    const childDateTableCell = this.childDateTableCell()
    return optimusDateTableCell ?? childDateTableCell ?? undefined
  })

  childRelativeDateTableCell = contentChild<TemplateRef<any> | undefined>('relativeDateTableCell')
  optimusRelativeDateTableCell = computed(() => {
    const templates = this.templates()
    const relativeDateTableCellTemplate = templates.find((t) => t.getType() === 'relativeDateTableCell')
    return relativeDateTableCellTemplate?.template ?? undefined
  })
  _relativeDateTableCell = computed(() => {
    const optimusRelativeDateTableCell = this.optimusRelativeDateTableCell()
    const childRelativeDateTableCell = this.childRelativeDateTableCell()
    return optimusRelativeDateTableCell ?? childRelativeDateTableCell ?? undefined
  })

  childTranslationKeyTableCell = contentChild<TemplateRef<any> | undefined>('translationKeyTableCell')
  optimusTranslationKeyTableCell = computed(() => {
    const templates = this.templates()
    const translationKeyTableCellTemplate = templates.find((t) => t.getType() === 'translationKeyTableCell')
    return translationKeyTableCellTemplate?.template ?? undefined
  })
  _translationKeyTableCell = computed(() => {
    const optimusTranslationKeyTableCell = this.optimusTranslationKeyTableCell()
    const childTranslationKeyTableCell = this.childTranslationKeyTableCell()
    return optimusTranslationKeyTableCell ?? childTranslationKeyTableCell ?? undefined
  })

  childGridItemSubtitleLines = contentChild<TemplateRef<any> | undefined>('gridItemSubtitleLines')
  optimusGridItemSubtitleLines = computed(() => {
    const templates = this.templates()
    const gridItemSubtitleLinesTemplate = templates.find((t) => t.getType() === 'gridItemSubtitleLines')
    return gridItemSubtitleLinesTemplate?.template ?? undefined
  })
  _gridItemSubtitleLines = computed(() => {
    const optimusGridItemSubtitleLines = this.optimusGridItemSubtitleLines()
    const childGridItemSubtitleLines = this.childGridItemSubtitleLines()
    return optimusGridItemSubtitleLines ?? childGridItemSubtitleLines ?? undefined
  })

  childListItemSubtitleLines = contentChild<TemplateRef<any> | undefined>('listItemSubtitleLines')
  optimusListItemSubtitleLines = computed(() => {
    const templates = this.templates()
    const listItemSubtitleLinesTemplate = templates.find((t) => t.getType() === 'listItemSubtitleLines')
    return listItemSubtitleLinesTemplate?.template ?? undefined
  })
  _listItemSubtitleLines = computed(() => {
    const optimusListItemSubtitleLines = this.optimusListItemSubtitleLines()
    const childListItemSubtitleLines = this.childListItemSubtitleLines()
    return optimusListItemSubtitleLines ?? childListItemSubtitleLines ?? undefined
  })

  rowGrouping = input<DataTableRowGroupingConfig | undefined>(undefined)

  groupCellTemplate = input<TemplateRef<any> | undefined>(undefined)
  childGroupCell = contentChild<TemplateRef<any> | undefined>('groupCell')
  optimusGroupCell = computed(() => {
    const templates = this.templates()
    const groupCellTemplate = templates.find((t) => t.getType() === 'groupCell')
    return groupCellTemplate?.template ?? undefined
  })
  _groupCell = computed(() => {
    return this.groupCellTemplate() ?? this.optimusGroupCell() ?? this.childGroupCell() ?? undefined
  })

  childStringTableCell = contentChild<TemplateRef<any> | undefined>('stringTableCell')
  optimusStringTableCell = computed(() => {
    const templates = this.templates()
    const stringTableCellTemplate = templates.find((t) => t.getType() === 'stringTableCell')
    return stringTableCellTemplate?.template ?? undefined
  })
  _stringTableCell = computed(() => {
    const optimusStringTableCell = this.optimusStringTableCell()
    const childStringTableCell = this.childStringTableCell()
    return optimusStringTableCell ?? childStringTableCell ?? undefined
  })

  childNumberTableCell = contentChild<TemplateRef<any> | undefined>('numberTableCell')
  optimusNumberTableCell = computed(() => {
    const templates = this.templates()
    const numberTableCellTemplate = templates.find((t) => t.getType() === 'numberTableCell')
    return numberTableCellTemplate?.template ?? undefined
  })
  _numberTableCell = computed(() => {
    const optimusNumberTableCell = this.optimusNumberTableCell()
    const childNumberTableCell = this.childNumberTableCell()
    return optimusNumberTableCell ?? childNumberTableCell ?? undefined
  })

  childGridItem = contentChild<TemplateRef<any> | undefined>('gridItem')
  optimusGridItem = computed(() => {
    const templates = this.templates()
    const gridItemTemplate = templates.find((t) => t.getType() === 'gridItem')
    return gridItemTemplate?.template ?? undefined
  })
  _gridItem = computed(() => {
    const optimusGridItem = this.optimusGridItem()
    const childGridItem = this.childGridItem()
    return optimusGridItem ?? childGridItem ?? undefined
  })

  childListItem = contentChild<TemplateRef<any> | undefined>('listItem')
  optimusListItem = computed(() => {
    const templates = this.templates()
    const listItemTemplate = templates.find((t) => t.getType() === 'listItem')
    return listItemTemplate?.template ?? undefined
  })
  _listItem = computed(() => {
    const optimusListItem = this.optimusListItem()
    const childListItem = this.childListItem()
    return optimusListItem ?? childListItem ?? undefined
  })

  childTopCenter = contentChild<TemplateRef<any> | undefined>('topCenter')
  optimusTopCenter = computed(() => this.templates().find((t) => t.getType() === 'topCenter')?.template)
  _topCenter = computed(() => this.optimusTopCenter() ?? this.childTopCenter())

  childTopStart = contentChild<TemplateRef<any> | undefined>('topStart')
  optimusTopStart = computed(() => this.templates().find((t) => t.getType() === 'topStart')?.template)
  _topStart = computed(() => this.optimusTopStart() ?? this.childTopStart())

  childTopEnd = contentChild<TemplateRef<any> | undefined>('topEnd')
  optimusTopEnd = computed(() => this.templates().find((t) => t.getType() === 'topEnd')?.template)
  _topEnd = computed(() => this.optimusTopEnd() ?? this.childTopEnd())

  childTopLeft = contentChild<TemplateRef<unknown>>('topLeft')
  optimusTopLeft = computed(() => this.templates().find((t) => t.getType() === 'topLeft')?.template)
  _topLeft = computed(() => this.childTopLeft() ?? this.optimusTopLeft())

  childTopRight = contentChild<TemplateRef<unknown>>('topRight')
  optimusTopRight = computed(() => this.templates().find((t) => t.getType() === 'topRight')?.template)
  _topRight = computed(() => this.childTopRight() ?? this.optimusTopRight())

  childListValue = contentChild<TemplateRef<any> | undefined>('listValue')
  optimusListValue = computed(() => {
    const templates = this.templates()
    const listValueTemplate = templates.find((t) => t.getType() === 'listValue')
    return listValueTemplate?.template ?? undefined
  })
  _listValue = computed(() => {
    const optimusListValue = this.optimusListValue()
    const childListValue = this.childListValue()
    return optimusListValue ?? childListValue ?? undefined
  })

  childTranslationKeyListValue = contentChild<TemplateRef<any> | undefined>('translationKeyListValue')
  optimusTranslationKeyListValue = computed(() => {
    const templates = this.templates()
    const translationKeyListValueTemplate = templates.find((t) => t.getType() === 'translationKeyListValue')
    return translationKeyListValueTemplate?.template ?? undefined
  })
  _translationKeyListValue = computed(() => {
    const optimusTranslationKeyListValue = this.optimusTranslationKeyListValue()
    const childTranslationKeyListValue = this.childTranslationKeyListValue()
    return optimusTranslationKeyListValue ?? childTranslationKeyListValue ?? undefined
  })

  childNumberListValue = contentChild<TemplateRef<any> | undefined>('numberListValue')
  optimusNumberListValue = computed(() => {
    const templates = this.templates()
    const numberListValueTemplate = templates.find((t) => t.getType() === 'numberListValue')
    return numberListValueTemplate?.template ?? undefined
  })
  _numberListValue = computed(() => {
    const optimusNumberListValue = this.optimusNumberListValue()
    const childNumberListValue = this.childNumberListValue()
    return optimusNumberListValue ?? childNumberListValue ?? undefined
  })

  childRelativeDateListValue = contentChild<TemplateRef<any> | undefined>('relativeDateListValue')
  optimusRelativeDateListValue = computed(() => {
    const templates = this.templates()
    const relativeDateListValueTemplate = templates.find((t) => t.getType() === 'relativeDateListValue')
    return relativeDateListValueTemplate?.template ?? undefined
  })
  _relativeDateListValue = computed(() => {
    const optimusRelativeDateListValue = this.optimusRelativeDateListValue()
    const childRelativeDateListValue = this.childRelativeDateListValue()
    return optimusRelativeDateListValue ?? childRelativeDateListValue ?? undefined
  })

  childStringListValue = contentChild<TemplateRef<any> | undefined>('stringListValue')
  optimusStringListValue = computed(() => {
    const templates = this.templates()
    const stringListValueTemplate = templates.find((t) => t.getType() === 'stringListValue')
    return stringListValueTemplate?.template ?? undefined
  })
  _stringListValue = computed(() => {
    const optimusStringListValue = this.optimusStringListValue()
    const childStringListValue = this.childStringListValue()
    return optimusStringListValue ?? childStringListValue ?? undefined
  })

  childDateListValue = contentChild<TemplateRef<any> | undefined>('dateListValue')
  optimusDateListValue = computed(() => {
    const templates = this.templates()
    const dateListValueTemplate = templates.find((t) => t.getType() === 'dateListValue')
    return dateListValueTemplate?.template ?? undefined
  })
  _dateListValue = computed(() => {
    const optimusDateListValue = this.optimusDateListValue()
    const childDateListValue = this.childDateListValue()
    return optimusDateListValue ?? childDateListValue ?? undefined
  })

  childTableFilterCell = contentChild<TemplateRef<any> | undefined>('tableFilterCell')
  optimusTableFilterCell = computed(() => {
    const templates = this.templates()
    const tableFilterCellTemplate = templates.find((t) => t.getType() === 'tableFilterCell')
    return tableFilterCellTemplate?.template ?? undefined
  })
  _tableFilterCell = computed(() => {
    const optimusTableFilterCell = this.optimusTableFilterCell()
    const childTableFilterCell = this.childTableFilterCell()
    return optimusTableFilterCell ?? childTableFilterCell ?? undefined
  })

  childDateTableFilterCell = contentChild<TemplateRef<any> | undefined>('dateTableFilterCell')
  optimusDateTableFilterCell = computed(() => {
    const templates = this.templates()
    const dateTableFilterCellTemplate = templates.find((t) => t.getType() === 'dateTableFilterCell')
    return dateTableFilterCellTemplate?.template ?? undefined
  })
  _dateTableFilterCell = computed(() => {
    const optimusDateTableFilterCell = this.optimusDateTableFilterCell()
    const childDateTableFilterCell = this.childDateTableFilterCell()
    return optimusDateTableFilterCell ?? childDateTableFilterCell ?? undefined
  })

  childRelativeDateTableFilterCell = contentChild<TemplateRef<any> | undefined>('relativeDateTableFilterCell')
  optimusRelativeDateTableFilterCell = computed(() => {
    const templates = this.templates()
    const relativeDateTableFilterCellTemplate = templates.find((t) => t.getType() === 'relativeDateTableFilterCell')
    return relativeDateTableFilterCellTemplate?.template ?? undefined
  })
  _relativeDateTableFilterCell = computed(() => {
    const optimusRelativeDateTableFilterCell = this.optimusRelativeDateTableFilterCell()
    const childRelativeDateTableFilterCell = this.childRelativeDateTableFilterCell()
    return optimusRelativeDateTableFilterCell ?? childRelativeDateTableFilterCell ?? undefined
  })

  childTranslationKeyTableFilterCell = contentChild<TemplateRef<any> | undefined>('translationKeyTableFilterCell')
  optimusTranslationKeyTableFilterCell = computed(() => {
    const templates = this.templates()
    const translationKeyTableFilterCellTemplate = templates.find((t) => t.getType() === 'translationKeyTableFilterCell')
    return translationKeyTableFilterCellTemplate?.template ?? undefined
  })
  _translationKeyTableFilterCell = computed(() => {
    const optimusTranslationKeyTableFilterCell = this.optimusTranslationKeyTableFilterCell()
    const childTranslationKeyTableFilterCell = this.childTranslationKeyTableFilterCell()
    return optimusTranslationKeyTableFilterCell ?? childTranslationKeyTableFilterCell ?? undefined
  })

  childStringTableFilterCell = contentChild<TemplateRef<any> | undefined>('stringTableFilterCell')
  optimusStringTableFilterCell = computed(() => {
    const templates = this.templates()
    const stringTableFilterCellTemplate = templates.find((t) => t.getType() === 'stringTableFilterCell')
    return stringTableFilterCellTemplate?.template ?? undefined
  })
  _stringTableFilterCell = computed(() => {
    const optimusStringTableFilterCell = this.optimusStringTableFilterCell()
    const childStringTableFilterCell = this.childStringTableFilterCell()
    return optimusStringTableFilterCell ?? childStringTableFilterCell ?? undefined
  })

  childNumberTableFilterCell = contentChild<TemplateRef<any> | undefined>('numberTableFilterCell')
  optimusNumberTableFilterCell = computed(() => {
    const templates = this.templates()
    const numberTableFilterCellTemplate = templates.find((t) => t.getType() === 'numberTableFilterCell')
    return numberTableFilterCellTemplate?.template ?? undefined
  })
  _numberTableFilterCell = computed(() => {
    const optimusNumberTableFilterCell = this.optimusNumberTableFilterCell()
    const childNumberTableFilterCell = this.childNumberTableFilterCell()
    return optimusNumberTableFilterCell ?? childNumberTableFilterCell ?? undefined
  })

  childColumnHeader = contentChild<TemplateRef<any> | undefined>('columnHeader')
  optimusColumnHeader = computed(() => {
    const templates = this.templates()
    const columnHeaderTemplate = templates.find((t) => t.getType() === 'columnHeader')
    return columnHeaderTemplate?.template ?? undefined
  })
  _columnHeader = computed(() => {
    const optimusColumnHeader = this.optimusColumnHeader()
    const childColumnHeader = this.childColumnHeader()
    return optimusColumnHeader ?? childColumnHeader ?? undefined
  })

  templates = contentChildren<PrimeTemplate>(PrimeTemplate)

  filtered = output<Filter[]>()
  sorted = output<Sort>()
  @Output() deleteItem = observableOutput<RowListGridData>()
  @Output() viewItem = observableOutput<RowListGridData>()
  @Output() editItem = observableOutput<RowListGridData>()
  @Output() selectionChanged = observableOutput<Row[]>()
  dataViewLayoutChange = output<'grid' | 'list' | 'table'>()
  displayedColumnKeysChange = output<string[]>()

  pageChanged = output<number>()
  pageSizeChanged = output<number>()

  @Output() rowExpanded = observableOutput<Row>()
  @Output() rowCollapsed = observableOutput<Row>()

  componentStateChanged = output<InteractiveDataViewComponentState>()

  @Input()
  set selectedGroupKey(value: string | undefined) {
    this.stateService.activeColumnGroupKey.set(value)
  }

  /** The currently selected column group key, as held in the data view state. */
  get selectedGroupKey(): string | undefined {
    return this.stateService.activeColumnGroupKey()
  }

  @Input()
  set data(value: RowListGridData[]) {
    this.stateService.data.set(value)
  }

  readonly columnGroupSlotName = 'onecx-column-group-selection'
  isColumnGroupSelectionComponentDefined$: Observable<boolean>
  isColumnGroupSelectionComponentDefined: Signal<boolean | undefined>
  groupSelectionChangedSlotEmitter = output<ColumnGroupData | undefined>()

  // Internal EventEmitter for handling slot's groupSelectionChanged output
  // Used for communication between the slot component and this component's internal logic
  readonly slotGroupSelectionChangeListener = new EventEmitter<ColumnGroupData | undefined>()

  private readonly logger = createLogger('InteractiveDataViewComponent')

  constructor() {
    this.isColumnGroupSelectionComponentDefined$ = this.slotService
      .isSomeComponentDefinedForSlot(this.columnGroupSlotName)
      .pipe(startWith(true))

    this.isColumnGroupSelectionComponentDefined = toSignal(this.isColumnGroupSelectionComponentDefined$)

    const subscription = this.slotGroupSelectionChangeListener.subscribe((event) => {
      this.triggerGroupSelectionChanged(event)
    })
    this.destroyRef.onDestroy(() => subscription.unsubscribe())

    effect(() => this.registerEventListenerForDataView())

    effect(() => {
      const filters = this.stateService.filters()
      this.filtered.emit(filters)
    })

    effect(() => {
      const sortField = this.stateService.sortColumn()
      const sortDirection = this.stateService.sortDirection()
      this.sorted.emit({ sortColumn: sortField, sortDirection })
    })

    effect(() => {
      const layout = this.stateService.layout()
      this.dataViewLayoutChange.emit(layout)
    })

    effect(() => {
      const page = this.stateService.activePage()
      this.pageChanged.emit(page)
    })

    effect(() => {
      const pageSize = this.stateService.pageSize()
      if (!pageSize) {
        return
      }
      this.pageSizeChanged.emit(pageSize)
    })

    effect(() => this.displayedColumnKeysChange.emit(this.displayedColumnKeys()))

    effect(() => {
      this.componentStateChanged.emit({
        activeColumnGroupKey: this.stateService.activeColumnGroupKey(),
        displayedColumns: this.displayedColumns(),
        actionColumnConfig: {
          frozen: this.stateService.actionColumnConfigFrozen(),
          position: this.stateService.actionColumnConfigPosition(),
        },
        layout: this.stateService.layout(),
        sorting: {
          sortColumn: this.stateService.sortColumn(),
          sortDirection: this.stateService.sortDirection(),
        },
        filters: this.stateService.filters(),
        activePage: this.stateService.activePage(),
        pageSize: this.stateService.pageSize(),
        selectedRows: this.stateService.selectedRows(),
      })
    })

    effect(() => {
      this.stateService.layout()
      untracked(() => {
        const columnGroupComponentDefined = this.isColumnGroupSelectionComponentDefined()
        if (columnGroupComponentDefined) {
          if (!(
            this.stateService.availableColumns().some((c) => c.nameKey === this.stateService.activeColumnGroupKey()) ||
            this.stateService.activeColumnGroupKey() === this.customGroupKey()
          )) {
            this.stateService.activeColumnGroupKey.set(undefined)
          }
        }
      })
    })

    // Warn when displayed columns transition from a non-empty state to empty after initialization
    effect(() => {
      const displayedColumns = this.displayedColumns()
      if (displayedColumns.length > 0) {
        this._hasHadColumns.set(true)
        return
      }
      // Only warn when we previously had columns (post-initial transition to empty)
      if (untracked(() => this._hasHadColumns())) {
        this.logger.warn(
          'Displayed columns is empty. The sort dropdown will have no sortable fields. ' +
            'Ensure at least one column is selected in the Column Picker or via displayedColumnKeys input.'
        )
      }
    })
  }

  /**
   * Triggers the group selection changed logic. This method should be called
   * when the column group selection changes, either from the UI or programmatically.
   * It updates the displayed columns, selected group key, and emits the change event.
   *
   * @param event The column group data, or undefined to use current state
   */
  triggerGroupSelectionChanged(event: ColumnGroupData | undefined): void {
    event ??= {
      activeColumns: this.displayedColumns(),
      groupKey: this.stateService.activeColumnGroupKey() ?? this.defaultGroupKey(),
    }
    const displayedColumnKeys = event.activeColumns.map((col) => col.id)
    this.displayedColumnKeys.set(displayedColumnKeys)
    this.stateService.activeColumnGroupKey.set(event.groupKey)
    this.groupSelectionChangedSlotEmitter.emit(event)
  }

  ngOnInit(): void {
    this.stateService.activeColumnGroupKey.set(this.defaultGroupKey())

    if (this.defaultGroupKey() && this.defaultGroupKey() !== this.customGroupKey()) {
      this.displayedColumnKeys.set(
        this.stateService
          .availableColumns()
          .filter((column) => column.predefinedGroupKeys?.includes(this.defaultGroupKey()))
          .map((column) => column.id)
      )
    }
  }

  filtering(event: any) {
    this.stateService.filters.set(event)
  }

  sorting(event: any) {
    this.stateService.sortDirection.set(event.sortDirection)
    this.stateService.sortColumn.set(event.sortColumn)
  }

  onDeleteElement(element: RowListGridData) {
    if (this.deleteItem.observed()) {
      this.deleteItem.emit(element)
    }
  }

  onViewElement(element: RowListGridData) {
    if (this.viewItem.observed()) {
      this.viewItem.emit(element)
    }
  }

  onEditElement(element: RowListGridData) {
    if (this.editItem.observed()) {
      this.editItem.emit(element)
    }
  }

  onDataViewLayoutChange(layout: ViewLayout) {
    this.stateService.layout.set(layout)
  }

  onSortChange($event: any) {
    this.stateService.sortColumn.set($event)
  }

  onSortDirectionChange($event: any) {
    this.stateService.sortDirection.set($event)
  }

  onColumnGroupSelectionChange(event: GroupSelectionChangedEvent) {
    const displayedColumnKeys = event.activeColumns.map((col) => col.id)
    this.displayedColumnKeys.set(displayedColumnKeys)
    this.stateService.activeColumnGroupKey.set(event.groupKey)
  }

  registerEventListenerForDataView() {
    this.forwardDataViewOutput(this.deleteItem, this.dataViewComponent()?.deleteItem, (event) =>
      this.onDeleteElement(event)
    )
    this.forwardDataViewOutput(this.viewItem, this.dataViewComponent()?.viewItem, (event) => this.onViewElement(event))
    this.forwardDataViewOutput(this.editItem, this.dataViewComponent()?.editItem, (event) => this.onEditElement(event))
    this.forwardDataViewOutput(this.selectionChanged, this.dataViewComponent()?.selectionChanged, (event) =>
      this.onRowSelectionChange(event)
    )
  }

  private forwardDataViewOutput<T>(
    parent: ObservableOutputEmitterRef<T>,
    child: ObservableOutputEmitterRef<T> | undefined,
    handler: (event: T) => void
  ) {
    if (parent.observed() && child && !child.observed()) {
      child.subscribe(handler)
    }
  }

  onColumnSelectionChange(event: ColumnSelectionChangedEvent) {
    const displayedColumnKeys = event.activeColumns.map((col) => col.id)
    this.displayedColumnKeys.set(displayedColumnKeys)
    this.stateService.activeColumnGroupKey.set(this.customGroupKey())
  }

  onActionColumnConfigChange(event: ActionColumnChangedEvent) {
    this.stateService.actionColumnConfigFrozen.set(event.frozenActionColumn)
    this.stateService.actionColumnConfigPosition.set(event.actionColumnPosition)
  }

  onRowSelectionChange(event: Row[]) {
    if (this.selectionChanged.observed()) {
      this.selectionChanged.emit(event)
    }
  }

  onPageChange(event: number) {
    this.stateService.activePage.set(event)
  }

  onPageSizeChange(event: number) {
    this.stateService.pageSize.set(event)
  }
}
