import { injectInstanceIdSuffix } from '../../utils/instance-id.utils'
import { Component, computed, effect, inject, Input, input, model, OnInit, output, signal, viewChild, ChangeDetectionStrategy } from '@angular/core'
import { normalizeHeadingLevel } from '../../utils/heading-level.utils'
import { DataTableColumn } from '../../model/data-table-column.model'
import { DataViewStateService } from '../../services/data-view-state.service'
import { PickList } from '@openng/optimus-ui/picklist'

export type ColumnSelectionChangedEvent = { activeColumns: DataTableColumn[] }
export type ActionColumnChangedEvent = {
  frozenActionColumn: boolean
  actionColumnPosition: 'left' | 'right'
}

export interface CustomGroupColumnSelectorComponentState {
  actionColumnConfig?: {
    frozen: boolean
    position: 'left' | 'right'
  }
  displayedColumns?: DataTableColumn[]
  activeColumnGroupKey?: string
}

@Component({
  standalone: false,
  selector: 'ocx-custom-group-column-selector',
  templateUrl: './custom-group-column-selector.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./custom-group-column-selector.component.scss'],
})
export class CustomGroupColumnSelectorComponent implements OnInit {
  /** Keeps the element ids unique per instance; empty for the first instance, see {@link injectInstanceIdSuffix}. */
  readonly idSuffix = injectInstanceIdSuffix('ocx-custom-group-column-selector')
  readonly stateService = inject(DataViewStateService)

  @Input()
  set columns(value: DataTableColumn[]) {
    this.stateService.availableColumns.set(value)
  }

  readonly displayedColumns = model<DataTableColumn[]>([])
  readonly customGroupKey = input<string>('')
  readonly dialogTitle = input<string>('')
  /**
   * Heading level (1-6) of the dialog title. Defaults to 2. The sub heading inside the dialog is one level deeper.
   */
  readonly dialogTitleHeadingLevel = input<number>(2)
  protected readonly dialogTitleLevel = computed(() => normalizeHeadingLevel(this.dialogTitleHeadingLevel()))
  protected readonly subTitleLevel = computed(() => Math.min(6, this.dialogTitleLevel() + 1))
  readonly dialogTitleKey = input<string>('')
  readonly openButtonTitle = input<string>('')
  readonly openButtonTitleKey = input<string>('')
  readonly openButtonAriaLabel = input<string>('')
  readonly openButtonAriaLabelKey = input<string>('')
  readonly saveButtonLabel = input<string>('')
  readonly saveButtonLabelKey = input<string>('')
  readonly saveButtonAriaLabel = input<string>('')
  readonly saveButtonAriaLabelKey = input<string>('')
  readonly cancelButtonLabel = input<string>('')
  readonly cancelButtonLabelKey = input<string>('')
  readonly cancelButtonAriaLabel = input<string>('')
  readonly cancelButtonAriaLabelKey = input<string>('')
  readonly activeColumnsLabel = input<string>('')
  readonly activeColumnsLabelKey = input<string>('')
  readonly inactiveColumnsLabel = input<string>('')
  readonly inactiveColumnsLabelKey = input<string>('')

  readonly hasActiveColumns = computed(() => this.displayedColumnsModel().length > 0)
  readonly draggableColumnGroupSelectorDialog = input<boolean>(true)
  readonly pickList = viewChild(PickList)

  /**
   * Controls whether the column selection dialog can be resized by the user.
   * Independent of {@link draggableColumnGroupSelectorDialog}.
   */
  readonly resizableColumnGroupSelectorDialog = input<boolean>(true)

  /**
   * When enabled, transfers rebuild both the active and inactive column lists in the order of
   * `availableColumns` instead of appending to the target, so the active columns keep the
   * main column order. When disabled, the normal PickList transfer order is preserved.
   */
  readonly restoreColumnGroupSelectorOrder = input<boolean>(false)

  /**
   * Whether the active-column membership or order differs from the committed
   * {@link displayedColumns}. Membership and order both count.
   */
  readonly columnsChanged = computed(() => {
    const model = this.displayedColumnsModel()
    const committed = this.displayedColumns()
    return model.length !== committed.length || model.some((column, index) => column.id !== committed[index].id)
  })

  /**
   * Whether the frozen/position action-column settings differ from the committed
   * `DataViewStateService` values.
   */
  readonly actionSettingsChanged = computed(
    () =>
      this.frozenActionColumnModel() !== this.stateService.actionColumnConfigFrozen() ||
      this.actionColumnPositionModel() !== this.stateService.actionColumnConfigPosition()
  )

  /**
   * Whether the Save button is enabled: at least one active column and either the columns or the
   * action settings have changed. Item highlighting alone is not a change.
   */
  readonly canSave = computed(() => this.hasActiveColumns() && (this.columnsChanged() || this.actionSettingsChanged()))

  @Input()
  set frozenActionColumn(value: boolean) {
    this.stateService.actionColumnConfigFrozen.set(value)
  }

  @Input()
  set actionColumnPosition(value: 'left' | 'right') {
    this.stateService.actionColumnConfigPosition.set(value)
  }

  readonly columnSelectionChanged = output<ColumnSelectionChangedEvent>()
  readonly actionColumnConfigChanged = output<ActionColumnChangedEvent>()
  readonly componentStateChanged = output<CustomGroupColumnSelectorComponentState>()

  readonly hiddenColumnsModel = signal<DataTableColumn[]>([])
  readonly displayedColumnsModel = signal<DataTableColumn[]>([])
  readonly frozenActionColumnModel = signal<boolean>(false)
  readonly actionColumnPositionModel = signal<'left' | 'right'>('right')
  readonly visible = signal<boolean>(false)
  /** ARIA state of the open button, set on the inner native button (pass-through of the root element), not on the p-button host. */
  readonly openButtonPt = computed(() => ({
    root: {
      'aria-haspopup': 'dialog',
      'aria-expanded': String(this.visible()),
      'aria-controls': this.visible() ? `customGroupColumnSelectorDialog${this.idSuffix}` : null,
    },
  }))

  readonly alignmentOptions = signal<{ label: string; value: 'left' | 'right' }[]>([
    {
      label: 'OCX_CUSTOM_GROUP_COLUMN_SELECTOR.CONFIGURE_ACTION_COLUMN.LEFT',
      value: 'left',
    },
    {
      label: 'OCX_CUSTOM_GROUP_COLUMN_SELECTOR.CONFIGURE_ACTION_COLUMN.RIGHT',
      value: 'right',
    },
  ])

  readonly frozenOptions = signal<{ label: string; value: boolean }[]>([
    {
      label: 'OCX_CUSTOM_GROUP_COLUMN_SELECTOR.CONFIGURE_ACTION_COLUMN.YES',
      value: true,
    },
    {
      label: 'OCX_CUSTOM_GROUP_COLUMN_SELECTOR.CONFIGURE_ACTION_COLUMN.NO',
      value: false,
    },
  ])

  private readonly _actionColumnState = computed(() => ({
    frozen: this.stateService.actionColumnConfigFrozen(),
    position: this.stateService.actionColumnConfigPosition(),
  }))

  constructor() {
    effect(() => {
      this.componentStateChanged.emit({
        actionColumnConfig: this._actionColumnState(),
        displayedColumns: this.displayedColumns(),
      })
    })
  }

  ngOnInit(): void {
    this.componentStateChanged.emit({
      actionColumnConfig: this._actionColumnState(),
      displayedColumns: this.displayedColumns(),
    })
  }

  syncColumnModels(restoreMainOrder = false) {
    if (restoreMainOrder) {
      const activeIds = new Set(this.displayedColumnsModel().map((column) => column.id))
      const inactiveIds = new Set(this.hiddenColumnsModel().map((column) => column.id))
      const originalColumns = this.stateService.availableColumns()
      const originalIds = new Set(originalColumns.map((column) => column.id))

      this.displayedColumnsModel.set([
        ...originalColumns.filter((column) => activeIds.has(column.id)),
        ...this.displayedColumnsModel().filter((column) => !originalIds.has(column.id)),
      ])
      this.hiddenColumnsModel.set([
        ...originalColumns.filter((column) => inactiveIds.has(column.id)),
        ...this.hiddenColumnsModel().filter((column) => !originalIds.has(column.id)),
      ])
      return
    }

    this.displayedColumnsModel.set([...this.displayedColumnsModel()])
    this.hiddenColumnsModel.set([...this.hiddenColumnsModel()])
  }

  onOpenCustomGroupColumnSelectionDialogClick() {
    this.resetColumnSelection()

    this.displayedColumnsModel.set([...this.displayedColumns()])

    const displayedIds = new Set(this.displayedColumnsModel().map((c) => c.id))
    this.hiddenColumnsModel.set(this.stateService.availableColumns().filter((column) => !displayedIds.has(column.id)))

    this.frozenActionColumnModel.set(this.stateService.actionColumnConfigFrozen())
    this.actionColumnPositionModel.set(this.stateService.actionColumnConfigPosition())

    this.visible.set(true)
  }

  /**
   * Clears the current PickList item selection (source and target) so a stale highlight from a
   * previous opening does not persist into a reopened dialog. It does not change column membership,
   * order, action settings, or the dialog visibility.
   */
  resetColumnSelection() {
    const pickList = this.pickList()
    if (!pickList) {
      return
    }
    pickList.setSelectionList(pickList.SOURCE_LIST, [])
    pickList.setSelectionList(pickList.TARGET_LIST, [])
    pickList.cd.markForCheck()
  }

  onSaveClick() {
    if (!this.canSave()) {
      return
    }

    this.visible.set(false)

    // Capture both change checks up front so a synchronous parent update triggered by the first
    // emitted event cannot suppress the second event in a combined save.
    const columnChanged = this.columnsChanged()
    const actionSettingsChanged = this.actionSettingsChanged()

    if (columnChanged) {
      this.columnSelectionChanged.emit({ activeColumns: [...this.displayedColumnsModel()] })
      this.componentStateChanged.emit({
        displayedColumns: [...this.displayedColumnsModel()],
      })
    }

    if (actionSettingsChanged) {
      this.actionColumnConfigChanged.emit({
        frozenActionColumn: this.frozenActionColumnModel(),
        actionColumnPosition: this.actionColumnPositionModel(),
      })
      this.componentStateChanged.emit({
        displayedColumns: [...this.displayedColumnsModel()],
        actionColumnConfig: {
          frozen: this.frozenActionColumnModel(),
          position: this.actionColumnPositionModel(),
        },
        activeColumnGroupKey: this.customGroupKey(),
      })

      this.stateService.actionColumnConfigFrozen.set(this.frozenActionColumnModel())
      this.stateService.actionColumnConfigPosition.set(this.actionColumnPositionModel())
      this.stateService.activeColumnGroupKey.set(this.customGroupKey())
    }
  }

  onCancelClick() {
    this.visible.set(false)
  }
}
