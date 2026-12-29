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
import { normalizeHeadingLevel } from '../../utils/heading-level.utils'
import { Router } from '@angular/router'
import { TranslateService } from '@ngx-translate/core'
import { AppStateService, UserService } from '@onecx/angular-integration-interface'
import { MfeInfo } from '@onecx/integration-interface'
import { MenuItem, OpenngIcons, PrimeTemplate } from '@openng/optimus-ui/api'
import { Menu } from '@openng/optimus-ui/menu'
import { Observable, combineLatest, debounceTime, map, mergeMap, of, switchMap, tap } from 'rxjs'
import { ColumnType } from '../../model/column-type.model'
import { DataAction } from '../../model/data-action'
import { DataSortDirection } from '../../model/data-sort-direction'
import { DataTableColumn } from '../../model/data-table-column.model'
import { Filter } from '../../model/filter.model'
import { ObjectUtils } from '../../utils/objectutils'
import { DataSortBase } from '../data-sort-base/data-sort-base'
import { Row } from '../data-table/data-table.component'
import { PermissionInput } from '../../model/permission.model'
import { HAS_PERMISSION_CHECKER } from '@onecx/angular-utils'
import { observableOutput, ObservableOutputEmitterRef } from '../../utils/observable-output.utils'
import { toObservable } from '@angular/core/rxjs-interop'
import { computedPrevious } from 'ngxtension/computed-previous'
import equal from 'fast-deep-equal'
import { handleAction, handleActionSync } from '../../utils/action-router.utils'
import { getRowLabel, isLabelField, truncateLabel } from '../../utils/row-action-label.utils'
import { injectInstanceIdSuffix } from '../../utils/instance-id.utils'
import { DataViewStateService } from '../../services/data-view-state.service'
import { DisplayedResultsAnnouncer } from '../../services/results-announcement.service'
import { RowListGridData } from '../../model/row-list-grid-data.model'

interface DataListGridActionFields {
  keys: { view: string; edit: string; delete: string }
  [field: string]: unknown
}

interface DataListGridBuiltInAction extends Omit<MenuItem, 'visible' | 'automationId'> {
  key: string
  permission: PermissionInput
  emitter: ObservableOutputEmitterRef<any>
  visible: boolean
}

const GRID_ACTION_ID = 'data-grid-action-button'
const GRID_ACTION_HIDDEN_ID = 'data-grid-action-button-hidden'

export type ListGridData = {
  id: string | number
  imagePath?: string | number
  [columnId: string]: unknown
}

export interface ListGridDataMenuItem extends MenuItem {
  permission: string
}

export interface DataListGridComponentState {
  activePage?: number
  pageSize?: number
}

const DEFAULT_ACTION_LABEL_KEY = 'OCX_DATA_LIST_GRID.MENU.DEFAULT'

@Component({
  standalone: false,
  selector: 'ocx-data-list-grid',
  templateUrl: './data-list-grid.component.html',
  styleUrls: ['./data-list-grid.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [
    {
      provide: DataViewStateService,
      useFactory: (parentService: DataViewStateService | null) => parentService ?? new DataViewStateService(),
      deps: [[new Optional(), new SkipSelf(), DataViewStateService]],
    },
  ],
})
export class DataListGridComponent extends DataSortBase implements OnInit {
  /** Keeps the element ids unique per instance; empty for the first instance, see {@link injectInstanceIdSuffix}. */
  readonly idSuffix = injectInstanceIdSuffix('ocx-data-list-grid')
  readonly stateService = inject(DataViewStateService)

  private readonly userService = inject(UserService)
  private readonly router = inject(Router)
  private readonly injector = inject(Injector)
  private readonly appStateService = inject(AppStateService)
  private readonly hasPermissionChecker = inject(HAS_PERMISSION_CHECKER, { optional: true })

  titleLineId = input<string>()
  /**
   * Heading level (1-6) of the item titles in the default grid and list items. Defaults to 2 as the page header renders the level 1 heading.
   */
  itemTitleHeadingLevel = input<number>(2)
  protected readonly itemTitleLevel = computed(() => normalizeHeadingLevel(this.itemTitleHeadingLevel()))
  subtitleLineIds = input<string[]>()
  /**
   * Field of an item whose value is used to name the item in accessible names of item-level buttons (e.g. "Edit: Product A").
   * It is validated against the column types like every other candidate, so a translation key, date or
   * relative date column is skipped. Without a usable value the title line, then the subtitle lines and
   * finally the item id are used.
   * The resolved label is not guaranteed to be unique: items sharing a value, or items whose only
   * fallback is an id such as a UUID, still get identical or hard-to-use names. Point this at a field
   * that distinguishes the items.
   */
  rowLabelField = input<string | undefined>()
  clientSideSorting = input<boolean>(true)
  clientSideFiltering = input<boolean>(true)
  /**
   * Whether new data is announced to screen readers. By default it is announced
   * unless a search header on the page announces the search results.
   * Filter and sort changes are always announced with the displayed item count.
   */
  announceResults = input<boolean>()
  private readonly resultsAnnouncer = new DisplayedResultsAnnouncer(this.announceResults, {
    results: 'OCX_DATA_LIST_GRID.SEARCH_RESULTS_FOUND',
    noResults: 'OCX_DATA_LIST_GRID.NO_SEARCH_RESULTS_FOUND',
  })
  sortStates = input<DataSortDirection[]>([])

  @Input()
  set page(value: number) {
    this.stateService.activePage.set(value)
  }

  @Input()
  set pageSize(value: number) {
    this.stateService.pageSize.set(value)
  }
  pageSizes = input<number[]>([10, 25, 50])

  displayedPageSize = computed(() => {
    const pageSize = this.stateService.pageSize()
    const pageSizes = this.pageSizes()

    return pageSize ?? pageSizes.find((val): val is number => typeof val === 'number') ?? 50
  })

  emptyResultsMessage = input<string | undefined>(undefined)
  fallbackImage = input<string>('placeholder.png')

  @Input()
  set layout(value: 'grid' | 'list') {
    this.stateService.layout.set(value)
  }

  viewPermission = input<PermissionInput>(undefined)
  editPermission = input<PermissionInput>(undefined)
  deletePermission = input<PermissionInput>(undefined)
  deleteActionVisibleField = input<string | undefined>(undefined)
  deleteActionEnabledField = input<string | undefined>(undefined)
  viewActionVisibleField = input<string | undefined>(undefined)
  viewActionEnabledField = input<string | undefined>(undefined)
  editActionVisibleField = input<string | undefined>(undefined)
  editActionEnabledField = input<string | undefined>(undefined)
  viewMenuItemKey = input<string | undefined>(undefined)
  editMenuItemKey = input<string | undefined>(undefined)
  deleteMenuItemKey = input<string | undefined>(undefined)
  paginator = input<boolean>(true)
  columnTemplates$: Observable<Record<string, TemplateRef<any> | null>> | undefined

  @Input()
  set columns(value: DataTableColumn[]) {
    this.stateService.columns.set(value)
  }

  filteredColumns = computed(() => {
    const subtitleLineIds = this.subtitleLineIds() ?? []
    const ids: string[] = [...subtitleLineIds]
    const titleLineId = this.titleLineId()
    if (titleLineId) {
      ids.unshift(titleLineId)
    }
    return this.stateService.columns().filter((c) => !ids.includes(c.id))
  })

  name = model<string | undefined>(undefined)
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

  @Input()
  set data(value: RowListGridData[]) {
    this.stateService.data.set(value)
  }
  previousData = computedPrevious(this.stateService.data)

  @Input()
  set filters(value: Filter[]) {
    this.stateService.filters.set(value)
  }
  previousFilters = computedPrevious(this.stateService.filters)

  @Input()
  set sortDirection(value: DataSortDirection) {
    this.stateService.sortDirection.set(value)
  }

  @Input()
  set sortField(value: string) {
    this.stateService.sortColumn.set(value)
  }

  private readonly permissions$ = this.getPermissions()

  gridItemSubtitleLinesTemplate = input<TemplateRef<any> | undefined>(undefined)
  gridItemSubtitleLinesChildTemplate = contentChild<TemplateRef<any>>('gridItemSubtitleLines')
  get gridItemSubtitleLines(): TemplateRef<any> | undefined {
    return this.gridItemSubtitleLinesTemplate() || this.gridItemSubtitleLinesChildTemplate()
  }

  listItemSubtitleLinesTemplate = input<TemplateRef<any> | undefined>(undefined)
  listItemSubtitleLinesChildTemplate = contentChild<TemplateRef<any>>('listItemSubtitleLines')
  get listItemSubtitleLines(): TemplateRef<any> | undefined {
    return this.listItemSubtitleLinesTemplate() || this.listItemSubtitleLinesChildTemplate()
  }

  listItemTemplate = input<TemplateRef<any> | undefined>(undefined)
  listItemChildTemplate = contentChild<TemplateRef<any>>('listItem')
  get listItem(): TemplateRef<any> | undefined {
    return this.listItemTemplate() || this.listItemChildTemplate()
  }

  gridItemTemplate = input<TemplateRef<any> | undefined>(undefined)
  gridItemChildTemplate = contentChild<TemplateRef<any>>('gridItem')
  get gridItem(): TemplateRef<any> | undefined {
    return this.gridItemTemplate() || this.gridItemChildTemplate()
  }

  listValueTemplate = input<TemplateRef<any> | undefined>(undefined)
  listValueChildTemplate = contentChild<TemplateRef<any>>('listValue')
  get listValue(): TemplateRef<any> | undefined {
    return this.listValueTemplate() || this.listValueChildTemplate()
  }

  translationKeyListValueTemplate = input<TemplateRef<any> | undefined>(undefined)
  translationKeyListValueChildTemplate = contentChild<TemplateRef<any>>('translationKeyListValue')
  get translationKeyListValue(): TemplateRef<any> | undefined {
    return this.translationKeyListValueTemplate() || this.translationKeyListValueChildTemplate()
  }

  numberListValueTemplate = input<TemplateRef<any> | undefined>(undefined)
  numberListValueChildTemplate = contentChild<TemplateRef<any>>('numberListValue')
  get numberListValue(): TemplateRef<any> | undefined {
    return this.numberListValueTemplate() || this.numberListValueChildTemplate()
  }

  relativeDateListValueTemplate = input<TemplateRef<any> | undefined>(undefined)
  relativeDateListValueChildTemplate = contentChild<TemplateRef<any>>('relativeDateListValue')
  get relativeDateListValue(): TemplateRef<any> | undefined {
    return this.relativeDateListValueTemplate() || this.relativeDateListValueChildTemplate()
  }

  stringListValueTemplate = input<TemplateRef<any> | undefined>(undefined)
  stringListValueChildTemplate = contentChild<TemplateRef<any>>('stringListValue')
  get stringListValue(): TemplateRef<any> | undefined {
    return this.stringListValueTemplate() || this.stringListValueChildTemplate()
  }

  dateListValueTemplate = input<TemplateRef<any> | undefined>(undefined)
  dateListValueChildTemplate = contentChild<TemplateRef<any>>('dateListValue')
  get dateListValue(): TemplateRef<any> | undefined {
    return this.dateListValueTemplate() || this.dateListValueChildTemplate()
  }

  @Input()
  set additionalActions(value: DataAction[]) {
    this.stateService.additionalActions.set(value)
  }

  inlineListActions = computed(() => {
    return this.stateService.additionalActions().filter((action) => !action.showAsOverflow)
  })
  overflowListActions = computed(() => {
    return this.stateService.additionalActions().filter((action) => action.showAsOverflow)
  })
  overflowListActions$ = toObservable(this.overflowListActions)
  currentMenuRow = signal<Row | null>(null)
  overflowListMenuItems$ = combineLatest([
    toObservable(this.overflowListActions),
    toObservable(this.currentMenuRow),
    this.permissions$,
  ]).pipe(
    map(([actions, row, permissions]) => ({
      actions: this.filterActionsBasedOnPermissions(actions, permissions),
      row,
    })),
    mergeMap(({ actions, row }) => {
      if (actions.length === 0) {
        return of([])
      }
      return this.translateService.get([...actions.map((a) => a.labelKey || DEFAULT_ACTION_LABEL_KEY)]).pipe(
        map((translations) => {
          return actions.map((a) => ({
            label: translations[a.labelKey || DEFAULT_ACTION_LABEL_KEY],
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

  @Output() viewItem = observableOutput<ListGridData | undefined>()
  @Output() editItem = observableOutput<ListGridData | undefined>()
  @Output() deleteItem = observableOutput<ListGridData | undefined>()

  pageChanged = output<number>()
  pageSizeChanged = output<number>()
  componentStateChanged = output<DataListGridComponentState>()

  get viewItemObserved(): boolean {
    const dv = this.injector.get('DataViewComponent', null)
    return dv?.viewItemObserved || dv?.viewItem.observed() || this.viewItem.observed()
  }
  get editItemObserved(): boolean {
    const dv = this.injector.get('DataViewComponent', null)
    return dv?.editItemObserved || dv?.editItem.observed() || this.editItem.observed()
  }
  get deleteItemObserved(): boolean {
    const dv = this.injector.get('DataViewComponent', null)
    return dv?.deleteItemObserved || dv?.deleteItem.observed() || this.deleteItem.observed()
  }

  observedOutputs = computed(() => {
    return (this.viewItemObserved ? 1 : 0) + (this.deleteItemObserved ? 1 : 0) + (this.editItemObserved ? 1 : 0)
  })

  get sortDirectionNumber(): number {
    if (this.stateService.sortDirection() === DataSortDirection.ASCENDING) return 1
    if (this.stateService.sortDirection() === DataSortDirection.DESCENDING) return -1
    return 0
  }

  selectedItem = signal<ListGridData | undefined>(undefined)

  permittedAdditionalActions$ = combineLatest([
    this.permissions$,
    toObservable(this.stateService.additionalActions),
  ]).pipe(
    map(([permissions, additionalActions]) => {
      return this.filterActionsBasedOnPermissions(additionalActions, permissions)
    })
  )

  gridMenuState$ = combineLatest([
    // Trigger the whole chain to recalculate when data changes, to update the enabled/visible state of menu items based on the selected row
    toObservable(this.stateService.data),
    this.permissions$,
    this.permittedAdditionalActions$,
    toObservable(this.selectedItem),
    toObservable(this.observedOutputs),
    toObservable(this.viewMenuItemKey),
    toObservable(this.editMenuItemKey),
    toObservable(this.deleteMenuItemKey),
    toObservable(this.viewPermission),
    toObservable(this.editPermission),
    toObservable(this.deletePermission),
    toObservable(this.viewActionEnabledField),
    toObservable(this.editActionEnabledField),
    toObservable(this.deleteActionEnabledField),
    toObservable(this.viewActionVisibleField),
    toObservable(this.editActionVisibleField),
    toObservable(this.deleteActionVisibleField),
  ]).pipe(
    map(
      ([
        _data,
        permissions,
        additionalActions,
        selectedItem,
        _observedOutputs,
        viewMenuItemKey,
        editMenuItemKey,
        deleteMenuItemKey,
        viewPermission,
        editPermission,
        deletePermission,
        viewActionEnabledField,
        editActionEnabledField,
        deleteActionEnabledField,
        viewActionVisibleField,
        editActionVisibleField,
        deleteActionVisibleField,
      ]) => {
        return {
          permissions,
          additionalActions,
          selectedItem,
          viewMenuItemKey: viewMenuItemKey || 'OCX_DATA_LIST_GRID.MENU.VIEW',
          editMenuItemKey: editMenuItemKey || 'OCX_DATA_LIST_GRID.MENU.EDIT',
          deleteMenuItemKey: deleteMenuItemKey || 'OCX_DATA_LIST_GRID.MENU.DELETE',
          viewPermission,
          editPermission,
          deletePermission,
          viewActionEnabledField,
          editActionEnabledField,
          deleteActionEnabledField,
          viewActionVisibleField,
          editActionVisibleField,
          deleteActionVisibleField,
        }
      }
    )
  )

  gridMenuItems$ = this.gridMenuState$.pipe(
    switchMap((params) => {
      return this.getGridActionsTranslations(params.additionalActions, {
        viewMenuItem: params.viewMenuItemKey,
        editMenuItem: params.editMenuItemKey,
        deleteMenuItem: params.deleteMenuItemKey,
      }).pipe(map((translations) => ({ ...params, translations })))
    }),
    map((params) =>
      this.mapGridMenuItems(
        params.permissions,
        params.additionalActions,
        params.selectedItem,
        params.translations,
        {
          viewPermission: params.viewPermission,
          editPermission: params.editPermission,
          deletePermission: params.deletePermission,
        },
        {
          keys: { view: params.viewMenuItemKey, edit: params.editMenuItemKey, delete: params.deleteMenuItemKey },
          viewAction: params.viewActionVisibleField,
          editAction: params.editActionVisibleField,
          deleteAction: params.deleteActionVisibleField,
          viewEnabled: params.viewActionEnabledField,
          editEnabled: params.editActionEnabledField,
          deleteEnabled: params.deleteActionEnabledField,
        }
      )
    )
  )

  displayedItems$ = combineLatest([
    toObservable(this.stateService.data),
    toObservable(this.stateService.filters),
    toObservable(this.stateService.sortColumn),
    toObservable(this.stateService.sortDirection),
    toObservable(this.stateService.columns),
    toObservable(this.clientSideFiltering),
    toObservable(this.clientSideSorting),
  ]).pipe(
    map(([data, filters, sortField, sortDirection, columns, clientSideFiltering, clientSideSorting]) => {
      return { data, filters, sortField, sortDirection, columns, clientSideFiltering, clientSideSorting }
    }),
    switchMap((params) =>
      this.translateItems(params.data, params.columns, params.clientSideFiltering, params.clientSideSorting).pipe(
        map((translatedItems) => ({ ...params, translatedItems }))
      )
    ),
    map((params) => ({
      ...params,
      filteredData: this.filterItems([params.data, params.filters], params.clientSideFiltering),
    })),
    tap((params) =>
      this.resultsAnnouncer.update(
        { ...params, items: params.data, sortColumn: params.sortField },
        params.filteredData.length
      )
    ),
    map((params) => ({
      ...params,
      data: this.sortItems(
        [params.filteredData, params.sortField, params.sortDirection, params.translatedItems],
        params.columns,
        params.clientSideSorting
      ),
    })),
    map(({ data }) => data)
  )
  fallbackImagePath$!: Observable<string>

  templates = contentChildren<PrimeTemplate>(PrimeTemplate)
  templates$ = toObservable(this.templates)

  viewTemplates = viewChildren<PrimeTemplate>(PrimeTemplate)
  viewTemplates$ = toObservable(this.viewTemplates)

  parentTemplates = model<PrimeTemplate[] | null | undefined>(undefined)
  parentTemplates$ = toObservable(this.parentTemplates)

  columnType = ColumnType
  private templatesObservables: Record<string, Observable<TemplateRef<any> | null>> = {}
  hasViewPermission$ = toObservable(this.viewPermission).pipe(
    map((permission) => {
      if (!permission) return []
      return Array.isArray(permission) ? permission : [permission]
    }),
    switchMap((permissionArray) => {
      if (permissionArray.length === 0) {
        return of(true)
      }
      return this.permissions$.pipe(map((permissions) => permissionArray.every((p) => permissions.includes(p))))
    })
  )

  constructor() {
    const locale = inject(LOCALE_ID)
    const translateService = inject(TranslateService)

    super(locale, translateService)

    effect(() => {
      const data = this.stateService.data()
      // Not track previousData change to avoid the trigger
      untracked(() => {
        const previousData = this.previousData()
        if (previousData.length && !equal(data, previousData)) {
          this.stateService.activePage.set(0)
        }
      })
    })

    effect(() => {
      const columns = this.stateService.columns()
      const obs = columns.map((c) => this.getTemplate(c))
      this.columnTemplates$ = combineLatest(obs).pipe(
        map((values) => Object.fromEntries(columns.map((c, i) => [c.id, values[i]]))),
        debounceTime(50)
      )
    })

    effect(() => {
      this.stateService.filters()
      // Not track previousFilters change to avoid the trigger
      untracked(() => {
        const previousFilters = this.previousFilters()
        if (previousFilters.length && !equal(this.stateService.filters(), previousFilters)) {
          this.stateService.activePage.set(0)
        }
      })
    })

    this.fallbackImagePath$ = this.appStateService.currentMfe$.pipe(
      map((currentMfe) => this.getFallbackImagePath(currentMfe))
    )

    effect(() => {
      this.emitComponentStateChanged()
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
  }

  ngOnInit(): void {
    this.name.set(this.name() || this.router.url.replace(/[^A-Za-z0-9]/, '_'))
  }

  onDeleteRow(element: ListGridData) {
    this.deleteItem.emit(element)
  }

  onViewRow(element: ListGridData) {
    this.viewItem.emit(element)
  }

  onEditRow(element: ListGridData) {
    this.editItem.emit(element)
  }

  imgError(item: ListGridData) {
    item.imagePath = ''
  }

  getFallbackImagePath(mfeInfo?: MfeInfo) {
    const baseUrl = mfeInfo?.remoteBaseUrl || '.'
    return `${baseUrl}/onecx-portal-lib/assets/images/${this.fallbackImage()}`
  }

  setSelectedItem(item: ListGridData) {
    this.selectedItem.set(item)
  }

  resolveFieldData(object: any, key: any) {
    return ObjectUtils.resolveFieldData(object, key)
  }

  emitComponentStateChanged() {
    this.componentStateChanged.emit({
      pageSize: this.displayedPageSize(),
      activePage: this.stateService.activePage(),
    })
  }

  onPageChange(event: any) {
    const page = event.first / event.rows
    this.page = page
    this.pageSize = event.rows
  }

  private readonly rowLabelFields = computed(() => {
    // title/subtitle lines may point at translation keys or dates, which make no sense as a label
    const columns = this.stateService.columns()
    const candidates: (string | undefined)[] = [
      this.rowLabelField(),
      this.titleLineId(),
      ...(this.subtitleLineIds() ?? []),
    ]
    return candidates.map((id) => (id && isLabelField(id, columns) ? id : undefined))
  })

  rowLabel(item: any): string {
    return truncateLabel(getRowLabel(item, this.rowLabelFields()))
  }

  fieldIsTruthy(object: any, key: any) {
    return !!this.resolveFieldData(object, key)
  }

  hasVisibleOverflowMenuItems(row: any) {
    return combineLatest([this.overflowListActions$, this.permissions$]).pipe(
      map(([actions, permission]) => this.filterActionsBasedOnPermissions(actions, permission)),
      map((actions) => actions.some((a) => !a.actionVisibleField || this.fieldIsTruthy(row, a.actionVisibleField)))
    )
  }

  toggleOverflowMenu(event: MouseEvent, menu: Menu, row: Row) {
    this.currentMenuRow.set(row)
    menu.toggle(event)
  }

  findTemplate(templates: PrimeTemplate[], names: string[]): PrimeTemplate | undefined {
    for (const name of names) {
      const template = templates.find((template) => template.name === name)
      if (template) {
        return template
      }
    }
    return undefined
  }

  getTemplate(column: DataTableColumn): Observable<TemplateRef<any> | null> {
    if (!this.templatesObservables[column.id]) {
      this.templatesObservables[column.id] = combineLatest([
        this.templates$,
        this.viewTemplates$,
        this.parentTemplates$,
      ]).pipe(
        map(([t, vt, pt]) => {
          const templates = [...t, ...vt, ...(pt ?? [])]
          const columnTemplate = templates.find((template) => template.name === column.id + 'IdListValue')?.template
          if (columnTemplate) {
            return columnTemplate
          }
          return this.getListValueTemplate(templates, column.columnType)
        })
      )
    }
    return this.templatesObservables[column.id]
  }

  private readonly listValueTemplates: Record<
    ColumnType,
    { override: () => TemplateRef<any> | undefined; names: string[] }
  > = {
    [ColumnType.DATE]: {
      override: () => this.dateListValue,
      names: ['dateListValue', 'defaultDateListValue'],
    },
    [ColumnType.NUMBER]: {
      override: () => this.numberListValue,
      names: ['numberListValue', 'defaultNumberListValue'],
    },
    [ColumnType.RELATIVE_DATE]: {
      override: () => this.relativeDateListValue,
      names: ['relativeDateListValue', 'defaultRelativeDateListValue'],
    },
    [ColumnType.TRANSLATION_KEY]: {
      override: () => this.translationKeyListValue,
      names: ['translationKeyListValue', 'defaultTranslationKeyListValue'],
    },
    [ColumnType.STRING]: {
      override: () => this.stringListValue,
      names: ['stringListValue', 'defaultStringListValue'],
    },
  }

  private getListValueTemplate(templates: PrimeTemplate[], columnType: ColumnType): TemplateRef<any> | null {
    const isKnownType = Object.hasOwn(this.listValueTemplates, columnType)
    const entry = this.listValueTemplates[isKnownType ? columnType : ColumnType.STRING]
    return entry.override() ?? this.findTemplate(templates, entry.names)?.template ?? null
  }

  private rowActionState(selectedItem: ListGridData | undefined, actionFields: DataListGridActionFields) {
    const enabledField = (action: string) => actionFields[action + 'Enabled'] as string | undefined
    const visibleField = (action: string) => actionFields[action + 'Action'] as string | undefined
    // Without a selection there is no row to read the fields from, so no action is disabled or hidden
    const enabledOf = (action: string) =>
      !!selectedItem && !!enabledField(action) && !this.fieldIsTruthy(selectedItem, enabledField(action))
    const visibleOf = (action: string) =>
      !visibleField(action) || !selectedItem || this.fieldIsTruthy(selectedItem, visibleField(action))
    return {
      viewDisabled: enabledOf('view'),
      editDisabled: enabledOf('edit'),
      deleteDisabled: enabledOf('delete'),
      viewVisible: visibleOf('view'),
      editVisible: visibleOf('edit'),
      deleteVisible: visibleOf('delete'),
    }
  }

  private builtInActionItem(action: DataListGridBuiltInAction): MenuItem {
    // Pick the MenuItem fields explicitly: spreading would leak key/permission/emitter onto p-menu.
    // Bracket access because MenuItem carries an index signature, which noPropertyAccessFromIndexSignature forbids dotting into.
    return {
      label: action['label'],
      icon: action['icon'],
      command: action['command'],
      disabled: action['disabled'],
      visible: action['visible'],
      automationId: action['visible'] ? GRID_ACTION_ID : GRID_ACTION_HIDDEN_ID,
    }
  }

  private mapGridMenuItems(
    permissions: string[],
    additionalActions: DataAction[],
    selectedItem: ListGridData | undefined,
    translations: Record<string, string>,
    actionPermissions: {
      viewPermission: PermissionInput
      editPermission: PermissionInput
      deletePermission: PermissionInput
    },
    actionFields: DataListGridActionFields
  ): MenuItem[] {
    const state = this.rowActionState(selectedItem, actionFields)
    const builtInActions: DataListGridBuiltInAction[] = [
      {
        key: 'view',
        permission: actionPermissions.viewPermission,
        emitter: this.viewItem,
        icon: OpenngIcons.EYE,
        label: translations[actionFields.keys.view],
        command: () => this.viewItem.emit(selectedItem),
        disabled: state.viewDisabled,
        visible: state.viewVisible,
      },
      {
        key: 'edit',
        permission: actionPermissions.editPermission,
        emitter: this.editItem,
        icon: OpenngIcons.PENCIL,
        label: translations[actionFields.keys.edit],
        command: () => this.editItem.emit(selectedItem),
        disabled: state.editDisabled,
        visible: state.editVisible,
      },
      {
        key: 'delete',
        permission: actionPermissions.deletePermission,
        emitter: this.deleteItem,
        icon: OpenngIcons.TRASH,
        label: translations[actionFields.keys.delete],
        command: () => this.deleteItem.emit(selectedItem),
        disabled: state.deleteDisabled,
        visible: state.deleteVisible,
      },
    ]

    return builtInActions
      .filter((action) => this.shouldDisplayAction(action.permission, action.emitter, permissions))
      .map((action) => this.builtInActionItem(action))
      .concat(additionalActions.map((a) => this.additionalActionItem(a, selectedItem, translations)))
  }

  private additionalActionItem(
    action: DataAction,
    selectedItem: ListGridData | undefined,
    translations: Record<string, string>
  ): MenuItem {
    const isVisible = !action.actionVisibleField || this.fieldIsTruthy(selectedItem, action.actionVisibleField)
    const isLink = typeof action.routerLink === 'string'
    return {
      label: translations[action.labelKey || DEFAULT_ACTION_LABEL_KEY],
      icon: action.icon,
      styleClass: (action.classes || []).join(' '),
      disabled:
        action.disabled ||
        (!!action.actionEnabledField && !this.fieldIsTruthy(selectedItem, action.actionEnabledField)),
      visible: isVisible,
      routerLink: isLink ? action.routerLink : undefined,
      command: isLink ? undefined : () => handleActionSync(this.router, action, selectedItem),
      automationId: isVisible ? GRID_ACTION_ID : GRID_ACTION_HIDDEN_ID,
    }
  }

  private getGridActionsTranslations(
    additionalActions: DataAction[],
    keys: {
      viewMenuItem: string
      editMenuItem: string
      deleteMenuItem: string
    }
  ): Observable<Record<string, string>> {
    return this.translateService.get([
      keys.viewMenuItem,
      keys.editMenuItem,
      keys.deleteMenuItem,
      ...additionalActions.map((a) => a.labelKey || DEFAULT_ACTION_LABEL_KEY),
    ])
  }

  private shouldDisplayAction(
    permission: PermissionInput,
    emitter: ObservableOutputEmitterRef<any>,
    userPermissions: string[]
  ): boolean {
    let permissions: string[] = []
    if (Array.isArray(permission)) {
      permissions = permission
    } else if (permission) {
      permissions = [permission]
    }
    return emitter.observed() && permissions.every((p) => userPermissions.includes(p))
  }

  private filterActionsBasedOnPermissions(actions: DataAction[], permissions: string[]): DataAction[] {
    return actions.filter((action) => {
      const actionPermissions = Array.isArray(action.permission) ? action.permission : [action.permission]
      return actionPermissions.every((p) => permissions.includes(p))
    })
  }

  private getPermissions(): Observable<string[]> {
    if (this.hasPermissionChecker?.getPermissions) {
      return this.hasPermissionChecker.getPermissions()
    }

    return this.userService.getPermissions()
  }

  async onActionClick(action: DataAction, item: any): Promise<void> {
    await handleAction(this.router, action, item)
  }

  private createMenuItemCommand(action: DataAction, row: any): () => void {
    return () => handleActionSync(this.router, action, row)
  }
}
