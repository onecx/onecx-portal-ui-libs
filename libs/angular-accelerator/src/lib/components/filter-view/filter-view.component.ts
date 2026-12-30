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
  viewChild,
  viewChildren,
  ElementRef,
  Injector,
  afterNextRender,
  ChangeDetectionStrategy,
} from '@angular/core'
import type { DataTableColumn } from '../../model/data-table-column.model'
import { Filter, FilterType } from '../../model/filter.model'
import { normalizeHeadingLevel } from '../../utils/heading-level.utils'
import { first } from 'rxjs'
import { ColumnType } from '../../model/column-type.model'
import { PrimeTemplate } from '@openng/optimus-ui/api'
import { ObjectUtils } from '../../utils/objectutils'
import { getFilterableColumns, limit } from '../../utils/filter.utils'
import { injectInstanceIdSuffix } from '../../utils/instance-id.utils'
import { filterRows, PANEL_TABLE_COLUMNS } from '../../utils/filter-rows.utils'
import { ColumnTemplateResolver, CHIP_TEMPLATE_NAMES, TABLE_TEMPLATE_NAMES } from './filter-view-template-names.utils'
import type { ColumnTemplates } from './filter-view-template-names.utils'
import { focusTargetAfterPanelDestroyed } from '../../utils/filter-focus.utils'
import { chipFocusTarget, renderedChips } from './filter-view-chip-focus.utils'
import { filterCountBadge } from './filter-view-badge.utils'
import type { ChipRemovalClicked } from './filter-view-chip-focus.utils'
import { filterValueLabel } from '../../utils/filter-value-label.utils'
import type { FilterValueLabelContext } from '../../utils/filter-value-label.utils'
import { Popover } from '@openng/optimus-ui/popover'
import type { Row } from '../data-table/data-table.component'
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop'
import type { Button } from '@openng/optimus-ui/button'
import { DataViewStateService } from '../../services/data-view-state.service'
import { LiveAnnouncer } from '@angular/cdk/a11y'
import { TranslateService } from '@ngx-translate/core'
import { AddFilterDialogOpener } from './filter-view-add-filter-dialog.utils'
import type { FilterDialogState } from './filter-view-add-filter-dialog.utils'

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

let nextInstanceId = 0

@Component({
  standalone: false,
  selector: 'ocx-filter-view',
  templateUrl: './filter-view.component.html',
  styleUrls: ['./filter-view.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [DataViewStateService],
})
export class FilterViewComponent {
  /**
   * Suffix for the static element ids of this template, empty for the first live instance.
   * The dynamic ids (`panelId`, `chipRemoveLabelId`, `chipTextId`) use `instanceId` instead: they are
   * never looked up by a literal id, so a stable monotonic value is enough there.
   * See {@link injectInstanceIdSuffix}.
   */
  readonly idSuffix = injectInstanceIdSuffix('ocx-filter-view')
  readonly translateService = inject(TranslateService)
  readonly liveAnnouncer = inject(LiveAnnouncer)
  private readonly destroyRef = inject(DestroyRef)
  private readonly injector = inject(Injector)
  private readonly locale = inject(LOCALE_ID)

  ColumnType = ColumnType
  FilterType = FilterType
  filterCountBadge = filterCountBadge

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

  readonly columnFilterTableColumns = PANEL_TABLE_COLUMNS

  readonly panel = viewChild(Popover)
  readonly manageButton = viewChild<Button>('manageButton')
  readonly addFilterChip = viewChild<ElementRef<HTMLButtonElement>>('addFilterChip')
  readonly chipRemoveButtons = viewChildren<ElementRef<HTMLButtonElement>>('chipRemoveButton')

  readonly defaultTemplates = viewChildren(PrimeTemplate)
  readonly defaultTemplates$ = toObservable(this.defaultTemplates)

  readonly trigger = signal<HTMLElement | undefined>(undefined)
  /** Unique per instance so `aria-controls` and the chip accessible names never point at another filter view. */
  private readonly instanceId = nextInstanceId++
  readonly panelId = `ocxFilterViewPanel-${this.instanceId}`
  /** Id of the hidden "Remove filter" text that prefixes the accessible name of every chip remove button. */
  readonly chipRemoveLabelId = `ocxFilterViewChipRemoveLabel-${this.instanceId}`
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

  private readonly addFilterDialog = new AddFilterDialogOpener(this.dialogState(), (filters) =>
    this.applyFilters(filters)
  )

  constructor() {
    this.resetTriggerWhenPanelIsDestroyed()
    this.mapInputTemplates()
    this.buildColumnTemplates()
    this.announceFilterChanges()
  }

  /** What the add filter dialog opener reads from the view state. */
  private dialogState(): FilterDialogState {
    return {
      data: () => this.stateService.data(),
      filters: () => this.stateService.filters(),
    }
  }

  /**
   * A destroyed popover never emits onHide, so a template switch that removes the open panel would
   * leave aria-expanded set and the focus inside the removed subtree.
   */
  private resetTriggerWhenPanelIsDestroyed(): void {
    effect(() => {
      if (this.panel()) return
      if (!this.panelOpen()) return
      this.panelOpen.set(false)
      afterNextRender({ read: () => this.focusAfterPanelDestroyed() }, { injector: this.injector })
    })
  }

  private mapInputTemplates(): void {
    effect(() => {
      const templates = this.templates()

      templates?.forEach((item) => {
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
  }

  readonly filterViewNoSelection = signal<TemplateRef<any> | undefined>(undefined)
  readonly filterViewChipContent = signal<TemplateRef<any> | undefined>(undefined)
  readonly filterViewShowMoreChip = signal<TemplateRef<any> | undefined>(undefined)

  readonly filterableColumns = computed<DataTableColumn[]>(() =>
    getFilterableColumns(this.activeOrAllColumns() ?? this.stateService.availableColumns())
  )

  readonly templates = input<readonly PrimeTemplate[] | null | undefined>(undefined)
  readonly templates$ = toObservable(this.templates)

  readonly columnFilterDataRows = computed<FilterViewRowDetailData[]>(() =>
    filterRows(this.stateService.filters(), this.stateService.availableColumns())
  )

  chipTemplates$: ColumnTemplates | undefined
  tableTemplates$: ColumnTemplates | undefined

  private readonly columnTemplates = new ColumnTemplateResolver(this.defaultTemplates$, this.templates$)

  private buildColumnTemplates(): void {
    effect(() => {
      const cols = this.stateService.availableColumns()
      this.chipTemplates$ = this.columnTemplates.resolve(CHIP_TEMPLATE_NAMES, cols)
      this.tableTemplates$ = this.columnTemplates.resolve(
        TABLE_TEMPLATE_NAMES,
        cols.concat(this.columnFilterTableColumns)
      )
    })
  }

  // The initial filters are not announced. Inside a data view the data component
  // announces the filtered result count instead of the filter count.
  private announceFilterChanges(): void {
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

  onResetFilersClick() {
    this.stateService.filters.set([])
  }

  onChipRemove(filter: Filter) {
    const filters = this.stateService.filters().filter((f) => f.value !== filter.value)
    this.stateService.filters.set(filters)
  }

  /**
   * Removes the chip and keeps keyboard focus in the filter view, as the removed chip's button is
   * gone. The clicked position cannot name the target: one click removes every filter that holds
   * the clicked value, and a filter without a column renders no chip at all.
   */
  onChipRemoveClick(filter: Filter) {
    const renderedChips = this.chipsNow()
    this.onChipRemove(filter)
    afterNextRender({ read: () => this.focusAfterChipRemoval({ filter, renderedChips }) }, { injector: this.injector })
  }

  private chipsNow(): Filter[] {
    const columns = this.stateService.availableColumns()
    return renderedChips(this.stateService.filters(), columns, this.selectDisplayedChips())
  }

  private focusAfterChipRemoval(clicked: ChipRemovalClicked) {
    chipFocusTarget(clicked, {
      renderedChips: this.chipsNow(),
      removeButtons: this.chipRemoveButtons(),
      fallback: this.addFilterChip()?.nativeElement ?? this.manageButton()?.el.nativeElement.firstChild,
    })?.focus()
  }

  /** Id of the visible text of the chip at the given position; used to name its remove button. */
  chipTextId(index: number): string {
    return `ocxFilterViewChipText-${this.instanceId}-${index}`
  }

  onFilterDelete(row: Row) {
    const filters = this.stateService
      .filters()
      .filter((f) => !(f.columnId === row['valueColumnId'] && f.value === row['value']))
    this.stateService.filters.set(filters)
  }

  /** Opens the "Add Filter" dialog for the filterable columns; does nothing if there are none. */
  onAddFilter(columnId?: string, event?: Event) {
    this.addFilterDialog.open(this.filterableColumns(), columnId, event)
  }

  /** Replaces the existing filters of every column contained in `newFilters`. */
  applyFilters(newFilters: Filter[]) {
    const currentFilters = this.stateService.filters()
    const editedColumns = new Set(newFilters.map((f) => f.columnId))

    this.stateService.filters.set([...currentFilters.filter((f) => !editedColumns.has(f.columnId)), ...newFilters])
  }

  /** Keeps the keyboard focus inside the filter view when the open panel is destroyed. */
  private focusAfterPanelDestroyed() {
    const trigger = this.trigger() as HTMLElement | undefined
    const target = focusTargetAfterPanelDestroyed<HTMLElement>({
      trigger,
      triggerStillRendered: !!trigger?.isConnected,
      addChip: this.addFilterChip()?.nativeElement,
      manageButton: this.manageButton()?.el.nativeElement.firstChild,
    }) as HTMLElement | undefined
    target?.focus()
  }

  focusTrigger() {
    const trigger = this.trigger()
    const manageButton = this.manageButton()
    if (trigger?.id === 'ocxFilterViewShowMore' + this.idSuffix) {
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
   * Returns the filter value for accessible names as the data table shows it, or undefined if it
   * cannot be represented as plain text (objects, dates, ...), in which case a generic name is used.
   */
  removeFilterValue(row: Row): string | undefined {
    return filterValueLabel({ value: row['value'], valueColumnId: row['valueColumnId'] }, this.labelContext())
  }

  /**
   * How the data table names a value, so the accessible name of a remove button matches the text
   * the user can see in that row. A name is built while the template renders, so it reads the
   * translation that is loaded now; the pipe re-renders when a language loads later.
   */
  private labelContext(): FilterValueLabelContext {
    return {
      columns: this.stateService.availableColumns(),
      translate: (key: string) => this.loadedTranslation(key),
      locale: this.locale,
    }
  }

  /**
   * The translation loaded now, or undefined while it is still loading. This is the same read the
   * translate pipe and directive take from the loaded translations before they subscribe, so a name
   * never depends on a stream and can never be empty: a key without a translation reads as itself.
   */
  private loadedTranslation(key: string): string | undefined {
    const loaded = this.translateService.getParsedResult(key)
    return typeof loaded === 'string' ? loaded : undefined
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
