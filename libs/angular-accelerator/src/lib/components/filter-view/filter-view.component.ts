import { injectInstanceIdSuffix } from '../../utils/instance-id.utils'
import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  Input,
  input,
  output,
  signal,
  TemplateRef,
  viewChild,
  viewChildren,
  ElementRef,
  Injector,
  afterNextRender,
  ChangeDetectionStrategy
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
import { getFilterableColumns, limit } from '../../utils/filter.utils'
import { Popover } from '@openng/optimus-ui/popover'
import { Row } from '../data-table/data-table.component'
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop'
import { Button } from '@openng/optimus-ui/button'
import { DataViewStateService } from '../../services/data-view-state.service'
import { LiveAnnouncer } from '@angular/cdk/a11y'
import { TranslateService } from '@ngx-translate/core'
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

@Component({
  standalone: false,
  selector: 'ocx-filter-view',
  templateUrl: './filter-view.component.html',
  styleUrls: ['./filter-view.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [DataViewStateService],
})
export class FilterViewComponent {
  /** Keeps the element ids unique per instance; empty for the first instance, see {@link injectInstanceIdSuffix}. */
  readonly idSuffix = injectInstanceIdSuffix('ocx-filter-view')
  readonly translateService = inject(TranslateService)
  readonly liveAnnouncer = inject(LiveAnnouncer)
  private readonly destroyRef = inject(DestroyRef)
  private readonly injector = inject(Injector)
  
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
  readonly addFilterChip = viewChild<ElementRef<HTMLButtonElement>>('addFilterChip')
  readonly chipRemoveButtons = viewChildren<ElementRef<HTMLButtonElement>>('chipRemoveButton')

  readonly defaultTemplates = viewChildren(PrimeTemplate)
  readonly defaultTemplates$ = toObservable(this.defaultTemplates)

  readonly trigger = signal<HTMLElement | undefined>(undefined)
  /** Unique per instance so aria-controls never points at another filter view's panel. */
  readonly panelId = `ocxFilterViewPanel${this.idSuffix}`
  /** Id of the hidden "Remove filter" text that prefixes the accessible name of every chip remove button. */
  readonly chipRemoveLabelId = `ocxFilterViewChipRemoveLabel${this.idSuffix}`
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
    // the popover is destroyed while open (template switch): onHide never fires, so reset the trigger state
    effect(() => {
      if (!this.panel()) this.panelOpen.set(false)
    })
    effect(() => {
      const t = this.templates()

      t?.forEach((item) => {
        switch (item.getType()) {
          case 'filterViewNoSelection':
            this.filterViewNoSelection.set(item.template)
            break
          case 'filterViewChipContent':
            this.filterViewChipContent.set(item.template)
            break
          case 'filterViewShowMoreChip':
            this.filterViewShowMoreChip.set(item.template)
            break
        }
      })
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

  /**
   * Removes the filter of the chip at the given position and keeps keyboard focus in the filter view,
   * as the removed chip's button is gone: focus goes to the next remove button, else the previous one,
   * else the add filter chip, else the manage button (shown instead of the chips below desktop size).
   */
  onChipRemoveClick(filter: Filter, index: number) {
    this.onChipRemove(filter)
    afterNextRender({ read: () => this.focusAfterChipRemoval(index) }, { injector: this.injector })
  }

  private focusAfterChipRemoval(index: number) {
    const removeButtons = this.chipRemoveButtons()
    const target: HTMLElement | undefined =
      removeButtons[index]?.nativeElement ??
      removeButtons[index - 1]?.nativeElement ??
      this.addFilterChip()?.nativeElement ??
      this.manageButton()?.el.nativeElement.firstChild
    target?.focus()
  }

  /** Id of the visible text of the chip at the given position; used to name its remove button. */
  chipTextId(index: number): string {
    return `ocxFilterViewChipText${this.idSuffix}-${index}`
  }

  onFilterDelete(row: Row) {
    const filters = this.stateService.filters().filter((f) => !(f.columnId === row['valueColumnId'] && f.value === row['value']))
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

    this.stateService.filters.set([
      ...currentFilters.filter((f) => !editedColumns.has(f.columnId)),
      ...newFilters,
    ])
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
    // currentTarget is the button itself, also when the click started on its inner text
    this.trigger.set(event.currentTarget ?? event.srcElement)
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
   * Returns a printable filter value for accessible names, or undefined if the value
   * cannot be represented as plain text (objects, dates, ...), in which case a generic name is used.
   */
  removeFilterValue(row: Row): string | undefined {
    const value = row['value']
    if (typeof value === 'string' || typeof value === 'number') {
      const text = String(value).trim()
      return text || undefined
    }
    return undefined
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
