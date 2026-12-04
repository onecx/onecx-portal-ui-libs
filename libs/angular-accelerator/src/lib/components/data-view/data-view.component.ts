import {
  Component,
  Injector,
  Input,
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
  output,
  signal,
  viewChild,
  ChangeDetectionStrategy
} from '@angular/core'
import { PrimeTemplate } from '@openng/optimus-ui/api'
import { DataAction } from '../../model/data-action'
import { DataSortDirection } from '../../model/data-sort-direction'
import { DataTableColumn } from '../../model/data-table-column.model'
import { DataTableRowGroupingConfig } from '../../model/data-table-row-grouping.model'
import { Filter } from '../../model/filter.model'
import { InteractiveExpandedRows, ViewLayout } from '../../model/view-layout.model'
import {
  DataListGridComponent,
  DataListGridComponentState,
} from '../data-list-grid/data-list-grid.component'
import { DataTableComponent, DataTableComponentState, Row, Sort } from '../data-table/data-table.component'
import { observableOutput } from '../../utils/observable-output.utils'
import { DataViewStateService } from '../../services/data-view-state.service'
import { RowListGridData } from '../../model/row-list-grid-data.model'

export type DataViewComponentState = DataListGridComponentState & DataTableComponentState

@Component({
  standalone: false,
  selector: 'ocx-data-view',
  templateUrl: './data-view.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [
    { provide: 'DataViewComponent', useExisting: DataViewComponent }, 
    {
      provide: DataViewStateService,
      useFactory: (parentService: DataViewStateService | null) => parentService ?? new DataViewStateService(),
      deps: [[new Optional(), new SkipSelf(), DataViewStateService]],
    }
  ],
})
export class DataViewComponent implements OnInit {
  private readonly injector = inject(Injector)
  readonly stateService = inject(DataViewStateService)

  dataListGridComponent = viewChild(DataListGridComponent)

  dataTableComponent = viewChild(DataTableComponent)

  deletePermission = input<string | string[]>()
  editPermission = input<string | string[]>()
  viewPermission = input<string | string[]>()
  deleteActionVisibleField = input<string | undefined>()
  deleteActionEnabledField = input<string | undefined>()
  viewActionVisibleField = input<string | undefined>()
  viewActionEnabledField = input<string | undefined>()
  editActionVisibleField = input<string | undefined>()
  editActionEnabledField = input<string | undefined>()
  tableSelectionEnabledField = input<string | undefined>()
  tableAllowSelectAll = input<boolean>(true)
  
  @Input()
  set data(value: RowListGridData[]) {
    this.stateService.data.set(value)
  }
  
  name = input<string>('')
  /** Field used to name a row/item in accessible names of its buttons (e.g. "Edit: Product A"). */
  rowLabelField = input<string | undefined>()
  titleLineId = input<string | undefined>()
  /** Heading level (1-6) of the item titles. Defaults to 2. */
  itemTitleHeadingLevel = input<number>(2)
  subtitleLineIds = input<string[]>()
  
  @Input()
  set page(value: number ) {
    this.stateService.activePage.set(value)
  }
  
  @Input()
  set pageSize(value: number | undefined) {
    this.stateService.pageSize.set(value)
  }
  
  @Input()
  set selectedRow(value: Row[]) {
    this.stateService.selectedRows.set(value)
  }
  
  @Input()
  set expandedRows(value: InteractiveExpandedRows) {
    this.stateService.expandedRows.set(value)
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
  set layout(value: ViewLayout) {
    this.stateService.layout.set(value)
  }

  @Input()
  set columns(value: DataTableColumn[]) {
    this.stateService.columns.set(value)
  }

  emptyResultsMessage = input<string | undefined>()
  clientSideSorting = input<boolean>(true)
  clientSideFiltering = input<boolean>(true)
  /**
   * Whether new data is announced to screen readers by the data table or list grid. By default it is
   * announced unless a search header on the page announces the search results.
   */
  announceResults = input<boolean>()
  fallbackImage = input<string>()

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

  @Input()
  set paginator(value: boolean) {
    this.stateService.listGridPaginator.set(value)
    this.stateService.tablePaginator.set(value)
  }

  @Input()
  set listGridPaginator(value: boolean) {
    this.stateService.listGridPaginator.set(value)
  }

  @Input()
  set tablePaginator(value: boolean) {
    this.stateService.tablePaginator.set(value)
  }

  totalRecordsOnServer = input<number | undefined>()
  currentPageShowingKey = input<string>('OCX_DATA_TABLE.SHOWING')
  currentPageShowingWithTotalOnServerKey = input<string>('OCX_DATA_TABLE.SHOWING_WITH_TOTAL_ON_SERVER')
  
  /**
   * Accessible name of the table. Falls back to the translated default (`OCX_DATA_TABLE.TABLE_ARIA_LABEL`).
   */
  tableAriaLabel = input<string | undefined>(undefined)
  expandable = input<boolean>(false)
  frozenExpandColumn = input<boolean>(false)

  sortStates = input<DataSortDirection[]>([])
  pageSizes = input<number[]>([10, 25, 50])

  rowGrouping = input<DataTableRowGroupingConfig | undefined>(undefined)

  groupCellTemplate = input<TemplateRef<any> | undefined>()
  groupCellChildTemplate = contentChild<TemplateRef<any>>('groupCellTemplate')
  get groupCell(): TemplateRef<any> | undefined {
    return this.groupCellTemplate() || this.groupCellChildTemplate()
  }

  stringTableCellTemplate = input<TemplateRef<any> | undefined>()
  stringTableCellChildTemplate = contentChild<TemplateRef<any>>('stringTableCellTemplate')
  get stringTableCell(): TemplateRef<any> | undefined {
    return this.stringTableCellTemplate() || this.stringTableCellChildTemplate()
  }

  numberTableCellTemplate = input<TemplateRef<any> | undefined>()
  numberTableCellChildTemplate = contentChild<TemplateRef<any>>('numberTableCellTemplate')
  get numberTableCell(): TemplateRef<any> | undefined {
    return this.numberTableCellTemplate() || this.numberTableCellChildTemplate()
  }

  dateTableCellTemplate = input<TemplateRef<any> | undefined>()
  dateTableCellChildTemplate = contentChild<TemplateRef<any>>('dateTableCellTemplate')
  get dateTableCell(): TemplateRef<any> | undefined {
    return this.dateTableCellTemplate() || this.dateTableCellChildTemplate()
  }

  tableCellTemplate = input<TemplateRef<any> | undefined>()
  tableCellChildTemplate = contentChild<TemplateRef<any>>('tableCellTemplate')
  get tableCell(): TemplateRef<any> | undefined {
    return this.tableCellTemplate() || this.tableCellChildTemplate()
  }

  translationKeyTableCellTemplate = input<TemplateRef<any> | undefined>()
  translationKeyTableCellChildTemplate = contentChild<TemplateRef<any>>('translationKeyTableCellTemplate')
  get translationKeyTableCell(): TemplateRef<any> | undefined {
    return this.translationKeyTableCellTemplate() || this.translationKeyTableCellChildTemplate()
  }

  gridItemSubtitleLinesTemplate = input<TemplateRef<any> | undefined>()
  gridItemSubtitleLinesChildTemplate = contentChild<TemplateRef<any>>('gridItemSubtitleLinesTemplate')
  get gridItemSubtitleLines(): TemplateRef<any> | undefined {
    return this.gridItemSubtitleLinesTemplate() || this.gridItemSubtitleLinesChildTemplate()
  }

  listItemSubtitleLinesTemplate = input<TemplateRef<any> | undefined>()
  listItemSubtitleLinesChildTemplate = contentChild<TemplateRef<any>>('listItemSubtitleLinesTemplate')
  get listItemSubtitleLines(): TemplateRef<any> | undefined {
    return this.listItemSubtitleLinesTemplate() || this.listItemSubtitleLinesChildTemplate()
  }
  gridItemTemplate = input<TemplateRef<any> | undefined>()
  gridItemChildTemplate = contentChild<TemplateRef<any>>('gridItemTemplate')
  get gridItem(): TemplateRef<any> | undefined {
    return this.gridItemTemplate() || this.gridItemChildTemplate()
  }

  listItemTemplate = input<TemplateRef<any> | undefined>()
  listItemChildTemplate = contentChild<TemplateRef<any>>('listItemTemplate')
  get listItem(): TemplateRef<any> | undefined {
    return this.listItemTemplate() || this.listItemChildTemplate()
  }

  relativeDateTableCellTemplate = input<TemplateRef<any> | undefined>()
  relativeDateTableCellChildTemplate = contentChild<TemplateRef<any>>('relativeDateTableCellTemplate')
  get relativeDateTableCell(): TemplateRef<any> | undefined {
    return this.relativeDateTableCellTemplate() || this.relativeDateTableCellChildTemplate()
  }

  listValueTemplate = input<TemplateRef<any> | undefined>()
  listValueChildTemplate = contentChild<TemplateRef<any>>('listValueTemplate')
  get listValue(): TemplateRef<any> | undefined {
    return this.listValueTemplate() || this.listValueChildTemplate()
  }
  translationKeyListValueTemplate = input<TemplateRef<any> | undefined>()
  translationKeyListValueChildTemplate = contentChild<TemplateRef<any>>('translationKeyListValueTemplate')
  get translationKeyListValue(): TemplateRef<any> | undefined {
    return this.translationKeyListValueTemplate() || this.translationKeyListValueChildTemplate()
  }
  numberListValueTemplate = input<TemplateRef<any> | undefined>()
  numberListValueChildTemplate = contentChild<TemplateRef<any>>('numberListValueTemplate')
  get numberListValue(): TemplateRef<any> | undefined {
    return this.numberListValueTemplate() || this.numberListValueChildTemplate()
  }
  relativeDateListValueTemplate = input<TemplateRef<any> | undefined>()
  relativeDateListValueChildTemplate = contentChild<TemplateRef<any>>('relativeDateListValueTemplate')
  get relativeDateListValue(): TemplateRef<any> | undefined {
    return this.relativeDateListValueTemplate() || this.relativeDateListValueChildTemplate()
  }
  stringListValueTemplate = input<TemplateRef<any> | undefined>()
  stringListValueChildTemplate = contentChild<TemplateRef<any>>('stringListValueTemplate')
  get stringListValue(): TemplateRef<any> | undefined {
    return this.stringListValueTemplate() || this.stringListValueChildTemplate()
  }
  dateListValueTemplate = input<TemplateRef<any> | undefined>()
  dateListValueChildTemplate = contentChild<TemplateRef<any>>('dateListValueTemplate')
  get dateListValue(): TemplateRef<any> | undefined {
    return this.dateListValueTemplate() || this.dateListValueChildTemplate()
  }
  tableFilterCellTemplate = input<TemplateRef<any> | undefined>()
  tableFilterCellChildTemplate = contentChild<TemplateRef<any>>('tableFilterCellTemplate')
  get tableFilterCell(): TemplateRef<any> | undefined {
    return this.tableFilterCellTemplate() || this.tableFilterCellChildTemplate()
  }
  dateTableFilterCellTemplate = input<TemplateRef<any> | undefined>()
  dateTableFilterCellChildTemplate = contentChild<TemplateRef<any>>('dateTableFilterCellTemplate')
  get dateTableFilterCell(): TemplateRef<any> | undefined {
    return this.dateTableFilterCellTemplate() || this.dateTableFilterCellChildTemplate()
  }
  relativeDateTableFilterCellTemplate = input<TemplateRef<any> | undefined>()
  relativeDateTableFilterCellChildTemplate = contentChild<TemplateRef<any>>('relativeDateTableFilterCellTemplate')
  get relativeDateTableFilterCell(): TemplateRef<any> | undefined {
    return this.relativeDateTableFilterCellTemplate() || this.relativeDateTableFilterCellChildTemplate()
  }
  translationKeyTableFilterCellTemplate = input<TemplateRef<any> | undefined>()
  translationKeyTableFilterCellChildTemplate = contentChild<TemplateRef<any>>('translationKeyTableFilterCellTemplate')
  get translationKeyTableFilterCell(): TemplateRef<any> | undefined {
    return this.translationKeyTableFilterCellTemplate() || this.translationKeyTableFilterCellChildTemplate()
  }
  stringTableFilterCellTemplate = input<TemplateRef<any> | undefined>()
  stringTableFilterCellChildTemplate = contentChild<TemplateRef<any>>('stringTableFilterCellTemplate')
  get stringTableFilterCell(): TemplateRef<any> | undefined {
    return this.stringTableFilterCellTemplate() || this.stringTableFilterCellChildTemplate()
  }
  numberTableFilterCellTemplate = input<TemplateRef<any> | undefined>()
  numberTableFilterCellChildTemplate = contentChild<TemplateRef<any>>('numberTableFilterCellTemplate')
  get numberTableFilterCell(): TemplateRef<any> | undefined {
    return this.numberTableFilterCellTemplate() || this.numberTableFilterCellChildTemplate()
  }
  columnHeaderTemplate = input<TemplateRef<any> | undefined>()
  columnHeaderChildTemplate = contentChild<TemplateRef<any>>('columnHeaderTemplate')
  get columnHeader(): TemplateRef<any> | undefined {
    return this.columnHeaderTemplate() || this.columnHeaderChildTemplate()
  }


  @Input()
  set additionalActions(value: DataAction[]) {
    this.stateService.additionalActions.set(value)
  }

  filtered = output<Filter[]>()
  sorted = output<Sort>()
  @Output() deleteItem = observableOutput<RowListGridData>()
  @Output() viewItem = observableOutput<RowListGridData>()
  @Output() editItem = observableOutput<RowListGridData>()
  @Output() selectionChanged = observableOutput<Row[]>()
  pageChanged = output<number>()
  pageSizeChanged = output<number>()
  componentStateChanged = output<DataViewComponentState>()
  @Output() rowExpanded = observableOutput<Row>()
  @Output() rowCollapsed = observableOutput<Row>()

  firstColumnId = signal<string | undefined>(undefined)

  parentTemplates = input<readonly PrimeTemplate[] | null | undefined>()

  templates = contentChildren(PrimeTemplate)

  templatesForChildren = computed(() => {
    const t = this.templates()
    const pt = this.parentTemplates()

    return [...t, ...(pt ?? [])]
  })

  get viewItemObserved(): boolean {
    return this.injector.get('InteractiveDataViewComponent', null)?.viewItem.observed() || this.viewItem.observed()
  }
  get editItemObserved(): boolean {
    return this.injector.get('InteractiveDataViewComponent', null)?.editItem.observed() || this.editItem.observed()
  }
  get deleteItemObserved(): boolean {
    return this.injector.get('InteractiveDataViewComponent', null)?.deleteItem.observed() || this.deleteItem.observed()
  }
  get selectionChangedObserved(): boolean {
    return (
      this.injector.get('InteractiveDataViewComponent', null)?.selectionChanged.observed() ||
      this.selectionChanged.observed()
    )
  }

  constructor() {
    effect(() => {
      this.registerEventListenerForListGrid()
    })

    effect(() => {
      this.registerEventListenerForDataTable()
    })

    effect(() => {
      const filters = this.stateService.filters()
      if (filters) {
        this.filtered.emit(filters)
      }
    })

    effect(() => {
      const sortField = this.stateService.sortColumn()
      const sortDirection = this.stateService.sortDirection()
      if (sortField && sortDirection) {
        this.sorted.emit({ sortColumn: sortField, sortDirection: sortDirection })
      }
    })

    effect(() => {
      const page = this.stateService.activePage()
      if (page !== undefined) {
        this.pageChanged.emit(page)
      }
    })

    effect(() => {
      const pageSize = this.stateService.pageSize()
      if (pageSize !== undefined) {
        this.pageSizeChanged.emit(pageSize)
      }
    })

    effect(() => {
      this.componentStateChanged.emit({
        filters: this.stateService.filters(),
        sorting: {
          sortColumn: this.stateService.sortColumn(),
          sortDirection: this.stateService.sortDirection(),
        },
        selectedRows: this.stateService.selectedRows(),
        activePage: this.stateService.activePage(),
        pageSize: this.stateService.pageSize(),
      })
    })
  }

  ngOnInit(): void {
    const columns = this.stateService.columns()
    if (columns && columns.length > 0) {
      this.firstColumnId.set(columns[0]?.id)
    }
  }

  registerEventListenerForListGrid() {
    if (this.stateService.layout() !== 'table') {
      if (this.deleteItem.observed()) {
        if (!this.dataListGridComponent()?.deleteItem.observed()) {
          this.dataListGridComponent()?.deleteItem.subscribe((event) => {
            this.deletingElement(event)
          })
        }
      }
      if (this.viewItem.observed()) {
        if (!this.dataListGridComponent()?.viewItem.observed()) {
          this.dataListGridComponent()?.viewItem.subscribe((event) => {
            this.viewingElement(event)
          })
        }
      }
      if (this.editItem.observed()) {
        if (!this.dataListGridComponent()?.editItem.observed()) {
          this.dataListGridComponent()?.editItem.subscribe((event) => {
            this.editingElement(event)
          })
        }
      }
    }
  }

  registerEventListenerForDataTable() {
    if (this.stateService.layout() === 'table') {
      if (this.deleteItem.observed()) {
        if (!this.dataTableComponent()?.deleteTableRow.observed()) {
          this.dataTableComponent()?.deleteTableRow.subscribe((event) => {
            this.deletingElement(event)
          })
        }
      }
      if (this.viewItem.observed()) {
        if (!this.dataTableComponent()?.viewTableRow.observed()) {
          this.dataTableComponent()?.viewTableRow.subscribe((event) => {
            this.viewingElement(event)
          })
        }
      }
      if (this.editItem.observed()) {
        if (!this.dataTableComponent()?.editTableRow.observed()) {
          this.dataTableComponent()?.editTableRow.subscribe((event) => {
            this.editingElement(event)
          })
        }
      }
      if (this.selectionChangedObserved) {
        if (!this.dataTableComponent()?.selectionChanged.observed()) {
          this.dataTableComponent()?.selectionChanged.subscribe((event) => {
            this.onRowSelectionChange(event)
          })
        }
      }
    }
  }

  filtering(event: any) {
    this.stateService.filters.set(event.filters)
  }

  sorting(event: any) {
    this.stateService.sortDirection.set(event.sortDirection)
    this.stateService.sortColumn.set(event.sortColumn)
  }

  deletingElement(event: any) {
    if (this.deleteItemObserved) {
      this.deleteItem.emit(event)
    }
  }

  viewingElement(event: any) {
    if (this.viewItemObserved) {
      this.viewItem.emit(event)
    }
  }
  editingElement(event: any) {
    if (this.editItemObserved) {
      this.editItem.emit(event)
    }
  }

  onRowSelectionChange(event: Row[]) {
    if (this.selectionChangedObserved) {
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

